import { BadRequestException, ConflictException, UnauthorizedException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { hash } from '@node-rs/argon2';
import { EstadoUsuario, Rol, type Usuario } from '@prisma/client';
import type { AuditoriaService } from '../auditoria/auditoria.service';
import type { Entorno } from '../config/env.validation';
import type { CorreoService } from '../correo/correo.service';
import type { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';
import type { TokensService } from './tokens.service';

const CLAVE = 'ClaveDePrueba2026';

function usuarioDePrueba(extra: Partial<Usuario> = {}): Usuario {
  return {
    id: 'usuario-1',
    email: 'ana@icesi.edu.co',
    nombre: 'Ana',
    rol: Rol.ASPIRANTE,
    estado: EstadoUsuario.ACTIVO,
    passwordHash: 'hash-que-no-coincide',
    ...extra,
  } as Usuario;
}

/**
 * Espera que la llamada falle y devuelve el error.
 *
 * `expect(...).rejects` alcanza para comprobar el tipo, pero no para comparar
 * dos errores entre si, que es lo que hace falta donde el mensaje tiene que ser
 * identico.
 */
async function errorDe(promesa: Promise<unknown>): Promise<Error> {
  const resultado = await promesa.then(
    () => null,
    (error: unknown) => error as Error,
  );

  if (!resultado) throw new Error('se esperaba un error y la llamada funciono');
  return resultado;
}

/**
 * El servicio con todo lo de afuera simulado.
 *
 * Lo que se prueba aqui son las reglas: quien entra, con que rol se crea una
 * cuenta y que se le cuenta a quien se equivoca. La base, el correo y la firma
 * de tokens son detalles de otra capa.
 *
 * Los dobles se guardan tambien en `espias`, aparte de armar los objetos que
 * recibe el servicio, para poder comprobarlos sin sacar un metodo de su objeto.
 */
function montar(usuario: Usuario | null) {
  const espias = {
    buscarUsuario: jest.fn().mockResolvedValue(usuario),
    crearUsuario: jest
      .fn()
      .mockImplementation(({ data }: { data: Partial<Usuario> }) =>
        Promise.resolve(usuarioDePrueba({ ...data, id: 'usuario-nuevo' })),
      ),
    actualizarUsuario: jest.fn().mockResolvedValue(usuario),

    crearSesionRefresco: jest.fn().mockResolvedValue({ token: 'refresco', expiraEn: new Date() }),
    firmarAcceso: jest.fn().mockReturnValue('acceso'),
    crearTokenUsuario: jest.fn().mockResolvedValue('token-de-un-solo-uso'),
    buscarSesionVigente: jest.fn().mockResolvedValue(null),
    revocarSesion: jest.fn().mockResolvedValue(undefined),
    revocarSesionesDe: jest.fn().mockResolvedValue(undefined),

    enviarVerificacion: jest.fn().mockResolvedValue(undefined),
    enviarRecuperacion: jest.fn().mockResolvedValue(undefined),
  };

  const prisma = {
    usuario: {
      findUnique: espias.buscarUsuario,
      create: espias.crearUsuario,
      update: espias.actualizarUsuario,
    },
  } as unknown as PrismaService;

  const tokens = {
    crearSesionRefresco: espias.crearSesionRefresco,
    firmarAcceso: espias.firmarAcceso,
    crearTokenUsuario: espias.crearTokenUsuario,
    buscarSesionVigente: espias.buscarSesionVigente,
    revocarSesion: espias.revocarSesion,
    revocarSesionesDe: espias.revocarSesionesDe,
  } as unknown as TokensService;

  const correo = {
    enviarVerificacion: espias.enviarVerificacion,
    enviarRecuperacion: espias.enviarRecuperacion,
  } as unknown as CorreoService;

  const auditoria = {
    registrar: jest.fn().mockResolvedValue(undefined),
  } as unknown as AuditoriaService;
  const config = { get: () => 'http://localhost:3000' } as unknown as ConfigService<Entorno, true>;

  return {
    servicio: new AuthService(prisma, tokens, correo, auditoria, config),
    espias,
  };
}

const DATOS_REGISTRO = {
  email: 'Ana@Icesi.edu.co',
  password: CLAVE,
  nombre: 'Ana',
  autorizaDatos: true,
};

describe('AuthService', () => {
  describe('registro publico', () => {
    it('exige la autorizacion de tratamiento de datos', async () => {
      const { servicio } = montar(null);

      await expect(
        servicio.registrar({ ...DATOS_REGISTRO, autorizaDatos: false }, {}),
      ).rejects.toThrow(BadRequestException);
    });

    // El registro abierto no puede ser una puerta a crear cuentas con
    // permisos, mande lo que mande quien llama.
    it('siempre crea un ASPIRANTE, aunque pidan otro rol', async () => {
      const { servicio, espias } = montar(null);

      await servicio.registrar({ ...DATOS_REGISTRO, rol: Rol.ADMIN } as never, {});

      const [argumentos] = espias.crearUsuario.mock.calls[0] as [{ data: Usuario }];
      expect(argumentos.data.rol).toBe(Rol.ASPIRANTE);
    });

    it('guarda el correo normalizado y nunca la contrasena en claro', async () => {
      const { servicio, espias } = montar(null);

      await servicio.registrar(DATOS_REGISTRO, {});

      const [argumentos] = espias.crearUsuario.mock.calls[0] as [{ data: Usuario }];
      const { email, passwordHash } = argumentos.data;

      expect(email).toBe('ana@icesi.edu.co');
      expect(passwordHash).not.toContain(CLAVE);
      expect(passwordHash?.startsWith('$argon2')).toBe(true);
    });

    it('rechaza un correo que ya tiene cuenta', async () => {
      const { servicio } = montar(usuarioDePrueba());

      await expect(servicio.registrar(DATOS_REGISTRO, {})).rejects.toThrow(ConflictException);
    });
  });

  describe('ingreso', () => {
    it('entra con la contrasena correcta', async () => {
      const usuario = usuarioDePrueba({ passwordHash: await hash(CLAVE) });
      const { servicio, espias } = montar(usuario);

      const sesion = await servicio.ingresar({ email: usuario.email, password: CLAVE }, {});

      expect(sesion.tokenAcceso).toBe('acceso');
      expect(espias.crearSesionRefresco).toHaveBeenCalled();
    });

    // El mismo mensaje en los dos casos: si cambiara, el formulario serviria
    // para averiguar que correos tienen cuenta.
    it('dice lo mismo si el correo no existe que si la contrasena esta mal', async () => {
      const usuario = usuarioDePrueba({ passwordHash: await hash(CLAVE) });

      const sinCuenta = await errorDe(
        montar(null).servicio.ingresar({ email: 'nadie@icesi.edu.co', password: CLAVE }, {}),
      );
      const malaClave = await errorDe(
        montar(usuario).servicio.ingresar({ email: usuario.email, password: 'OtraClave2026' }, {}),
      );

      expect(sinCuenta).toBeInstanceOf(UnauthorizedException);
      expect(malaClave).toBeInstanceOf(UnauthorizedException);
      expect(sinCuenta.message).toBe(malaClave.message);
    });

    it('no deja entrar a una cuenta suspendida', async () => {
      const usuario = usuarioDePrueba({
        passwordHash: await hash(CLAVE),
        estado: EstadoUsuario.SUSPENDIDO,
      });
      const { servicio } = montar(usuario);

      await expect(
        servicio.ingresar({ email: usuario.email, password: CLAVE }, {}),
      ).rejects.toThrow(/suspendida/);
    });

    it('acepta el correo escrito con mayusculas', async () => {
      const usuario = usuarioDePrueba({ passwordHash: await hash(CLAVE) });
      const { servicio, espias } = montar(usuario);

      await servicio.ingresar({ email: '  Ana@ICESI.edu.co ', password: CLAVE }, {});

      expect(espias.buscarUsuario).toHaveBeenCalledWith({
        where: { email: 'ana@icesi.edu.co' },
      });
    });
  });

  describe('refresco', () => {
    it('no refresca sin token', async () => {
      const { servicio } = montar(null);

      await expect(servicio.refrescar(undefined, {})).rejects.toThrow(UnauthorizedException);
    });

    it('no refresca con un token que ya no vale', async () => {
      const { servicio } = montar(null);

      await expect(servicio.refrescar('token-vencido', {})).rejects.toThrow(UnauthorizedException);
    });

    // Rotacion: el token que se usa queda revocado y sale uno nuevo. Asi un
    // token robado sirve una sola vez.
    it('revoca el token anterior al emitir el nuevo', async () => {
      const usuario = usuarioDePrueba();
      const { servicio, espias } = montar(usuario);
      espias.buscarSesionVigente.mockResolvedValue({ usuarioId: usuario.id, usuario });

      const sesion = await servicio.refrescar('token-vigente', {});

      expect(espias.revocarSesion).toHaveBeenCalledWith('token-vigente');
      expect(sesion.tokenRefresco).toBe('refresco');
    });

    it('cierra todas las sesiones de una cuenta suspendida', async () => {
      const usuario = usuarioDePrueba({ estado: EstadoUsuario.SUSPENDIDO });
      const { servicio, espias } = montar(usuario);
      espias.buscarSesionVigente.mockResolvedValue({ usuarioId: usuario.id, usuario });

      await expect(servicio.refrescar('token-vigente', {})).rejects.toThrow(UnauthorizedException);
      expect(espias.revocarSesionesDe).toHaveBeenCalledWith(usuario.id);
    });
  });

  describe('recuperacion de contrasena', () => {
    // Responde igual exista o no la cuenta; la diferencia es que no manda nada.
    it('no revela que el correo no tiene cuenta', async () => {
      const { servicio, espias } = montar(null);

      await expect(servicio.solicitarRecuperacion('nadie@icesi.edu.co')).resolves.toBeUndefined();
      expect(espias.enviarRecuperacion).not.toHaveBeenCalled();
    });

    it('manda el enlace cuando la cuenta existe', async () => {
      const { servicio, espias } = montar(usuarioDePrueba());

      await servicio.solicitarRecuperacion('ana@icesi.edu.co');

      expect(espias.enviarRecuperacion).toHaveBeenCalledWith(
        'ana@icesi.edu.co',
        'Ana',
        expect.stringContaining('/restablecer?token='),
      );
    });

    it('tampoco manda nada a una cuenta suspendida', async () => {
      const { servicio, espias } = montar(usuarioDePrueba({ estado: EstadoUsuario.SUSPENDIDO }));

      await servicio.solicitarRecuperacion('ana@icesi.edu.co');

      expect(espias.enviarRecuperacion).not.toHaveBeenCalled();
    });
  });
});
