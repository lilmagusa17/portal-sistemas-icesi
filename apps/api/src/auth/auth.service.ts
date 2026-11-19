import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { hash, verify } from '@node-rs/argon2';
import { EstadoUsuario, Rol, TipoToken, type Usuario } from '@prisma/client';
import { AuditoriaService } from '../auditoria/auditoria.service';
import type { Entorno } from '../config/env.validation';
import { CorreoService } from '../correo/correo.service';
import { PrismaService } from '../prisma/prisma.service';
import type { IngresoDto, RegistroDto } from './dto/auth.dto';
import { TokensService } from './tokens.service';

export type Contexto = { ip?: string | null; agenteUsuario?: string | null };

export type SesionEmitida = {
  tokenAcceso: string;
  tokenRefresco: string;
  usuario: Usuario;
};

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokensService,
    private readonly correo: CorreoService,
    private readonly auditoria: AuditoriaService,
    private readonly config: ConfigService<Entorno, true>,
  ) {}

  private normalizarEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private enlaceWeb(ruta: string, token: string): string {
    const base = this.config.get('WEB_ORIGIN', { infer: true });
    return `${base}${ruta}?token=${encodeURIComponent(token)}`;
  }

  async hashearPassword(password: string): Promise<string> {
    return hash(password);
  }

  /** Hash senuelo para igualar el costo del ingreso cuando el correo no existe. */
  private senuelo: Promise<string> | null = null;
  private hashSenuelo(): Promise<string> {
    this.senuelo ??= hash('contrasena-senuelo-que-nadie-usa');
    return this.senuelo;
  }

  private async emitirSesion(usuario: Usuario, contexto: Contexto): Promise<SesionEmitida> {
    const { token: tokenRefresco } = await this.tokens.crearSesionRefresco(usuario.id, contexto);

    await this.prisma.usuario.update({
      where: { id: usuario.id },
      data: { ultimoIngresoEn: new Date() },
    });

    return {
      tokenAcceso: this.tokens.firmarAcceso(usuario),
      tokenRefresco,
      usuario,
    };
  }

  /** Registro publico: siempre crea un ASPIRANTE, nunca un rol con permisos. */
  async registrar(dto: RegistroDto, contexto: Contexto): Promise<SesionEmitida> {
    if (!dto.autorizaDatos) {
      throw new BadRequestException(
        'Debes autorizar el tratamiento de datos personales para crear la cuenta',
      );
    }

    const email = this.normalizarEmail(dto.email);
    const existente = await this.prisma.usuario.findUnique({ where: { email } });
    if (existente) {
      throw new ConflictException('Ya existe una cuenta con ese correo');
    }

    const usuario = await this.prisma.usuario.create({
      data: {
        email,
        passwordHash: await this.hashearPassword(dto.password),
        nombre: dto.nombre.trim(),
        apellido: dto.apellido?.trim() ?? null,
        telefono: dto.telefono?.trim() ?? null,
        rol: Rol.ASPIRANTE,
        estado: EstadoUsuario.ACTIVO,
      },
    });

    const token = await this.tokens.crearTokenUsuario(usuario.id, TipoToken.VERIFICACION_EMAIL);
    await this.correo.enviarVerificacion(
      usuario.email,
      usuario.nombre,
      this.enlaceWeb('/verificar-correo', token),
    );

    await this.auditoria.registrar({
      actorId: usuario.id,
      accion: 'auth.registro',
      entidad: 'Usuario',
      entidadId: usuario.id,
      ip: contexto.ip,
    });

    return this.emitirSesion(usuario, contexto);
  }

  async ingresar(dto: IngresoDto, contexto: Contexto): Promise<SesionEmitida> {
    const email = this.normalizarEmail(dto.email);
    const usuario = await this.prisma.usuario.findUnique({ where: { email } });

    // Si la cuenta no existe se verifica igual contra un hash senuelo: mismo
    // mensaje y mismo tiempo de respuesta, para que el formulario no sirva
    // para averiguar que correos tienen cuenta.
    const hashGuardado = usuario?.passwordHash ?? (await this.hashSenuelo());
    const coincide = await verify(hashGuardado, dto.password).catch(() => false);

    if (!usuario || !usuario.passwordHash || !coincide) {
      throw new UnauthorizedException('Correo o contraseña incorrectos');
    }

    if (usuario.estado === EstadoUsuario.SUSPENDIDO) {
      throw new UnauthorizedException('Esta cuenta está suspendida');
    }

    await this.auditoria.registrar({
      actorId: usuario.id,
      accion: 'auth.ingreso',
      entidad: 'Usuario',
      entidadId: usuario.id,
      ip: contexto.ip,
    });

    return this.emitirSesion(usuario, contexto);
  }

  /** Rota el token de refresco: el anterior queda revocado al usarse. */
  async refrescar(tokenRefresco: string | undefined, contexto: Contexto): Promise<SesionEmitida> {
    if (!tokenRefresco) throw new UnauthorizedException('No hay sesión que refrescar');

    const sesion = await this.tokens.buscarSesionVigente(tokenRefresco);
    if (!sesion) throw new UnauthorizedException('La sesión expiró, vuelve a ingresar');

    if (sesion.usuario.estado === EstadoUsuario.SUSPENDIDO) {
      await this.tokens.revocarSesionesDe(sesion.usuarioId);
      throw new UnauthorizedException('Esta cuenta está suspendida');
    }

    await this.tokens.revocarSesion(tokenRefresco);
    return this.emitirSesion(sesion.usuario, contexto);
  }

  async cerrarSesion(tokenRefresco: string | undefined, usuarioId?: string): Promise<void> {
    if (tokenRefresco) await this.tokens.revocarSesion(tokenRefresco);
    if (usuarioId) {
      await this.auditoria.registrar({
        actorId: usuarioId,
        accion: 'auth.cierre_sesion',
        entidad: 'Usuario',
        entidadId: usuarioId,
      });
    }
  }

  async verificarEmail(token: string): Promise<void> {
    const usuario = await this.tokens.consumirTokenUsuario(token, TipoToken.VERIFICACION_EMAIL);
    if (!usuario) throw new BadRequestException('El enlace no es válido o ya venció');

    await this.prisma.usuario.update({
      where: { id: usuario.id },
      data: { emailVerificadoEn: new Date(), estado: EstadoUsuario.ACTIVO },
    });
  }

  /**
   * Siempre responde lo mismo, exista o no el correo: el formulario de
   * recuperacion no debe servir para averiguar quien tiene cuenta.
   */
  async solicitarRecuperacion(emailCrudo: string): Promise<void> {
    const email = this.normalizarEmail(emailCrudo);
    const usuario = await this.prisma.usuario.findUnique({ where: { email } });

    if (!usuario || usuario.estado === EstadoUsuario.SUSPENDIDO) {
      this.logger.log(`Solicitud de recuperacion para un correo sin cuenta activa: ${email}`);
      return;
    }

    const token = await this.tokens.crearTokenUsuario(usuario.id, TipoToken.RECUPERACION_PASSWORD);
    await this.correo.enviarRecuperacion(
      usuario.email,
      usuario.nombre,
      this.enlaceWeb('/restablecer', token),
    );
  }

  /** Cambiar la contrasena cierra todas las sesiones abiertas. */
  async restablecer(token: string, password: string): Promise<void> {
    const usuario = await this.tokens.consumirTokenUsuario(token, TipoToken.RECUPERACION_PASSWORD);
    if (!usuario) throw new BadRequestException('El enlace no es válido o ya venció');

    await this.prisma.usuario.update({
      where: { id: usuario.id },
      data: { passwordHash: await this.hashearPassword(password) },
    });
    await this.tokens.revocarSesionesDe(usuario.id);

    await this.auditoria.registrar({
      actorId: usuario.id,
      accion: 'auth.restablecer_password',
      entidad: 'Usuario',
      entidadId: usuario.id,
    });
  }

  /** Activa una cuenta creada por invitacion desde el panel. */
  async activarInvitacion(token: string, password: string): Promise<void> {
    const usuario = await this.tokens.consumirTokenUsuario(token, TipoToken.INVITACION);
    if (!usuario) throw new BadRequestException('La invitación no es válida o ya venció');

    await this.prisma.usuario.update({
      where: { id: usuario.id },
      data: {
        passwordHash: await this.hashearPassword(password),
        estado: EstadoUsuario.ACTIVO,
        emailVerificadoEn: new Date(),
      },
    });
  }

  async cambiarPassword(
    usuarioId: string,
    passwordActual: string,
    passwordNueva: string,
  ): Promise<void> {
    const usuario = await this.prisma.usuario.findUnique({ where: { id: usuarioId } });
    if (!usuario?.passwordHash) throw new UnauthorizedException('Sesión no válida');

    const coincide = await verify(usuario.passwordHash, passwordActual).catch(() => false);
    if (!coincide) throw new BadRequestException('La contraseña actual no coincide');

    await this.prisma.usuario.update({
      where: { id: usuarioId },
      data: { passwordHash: await this.hashearPassword(passwordNueva) },
    });
    await this.tokens.revocarSesionesDe(usuarioId);

    await this.auditoria.registrar({
      actorId: usuarioId,
      accion: 'auth.cambio_password',
      entidad: 'Usuario',
      entidadId: usuarioId,
    });
  }

  async perfil(usuarioId: string) {
    const usuario = await this.prisma.usuario.findUnique({
      where: { id: usuarioId },
      select: {
        id: true,
        email: true,
        nombre: true,
        apellido: true,
        rol: true,
        emailVerificadoEn: true,
      },
    });

    if (!usuario) throw new UnauthorizedException('Sesión no válida');

    return {
      id: usuario.id,
      email: usuario.email,
      nombre: usuario.nombre,
      apellido: usuario.apellido,
      rol: usuario.rol,
      emailVerificado: usuario.emailVerificadoEn !== null,
    };
  }

  /**
   * Cambia el nombre de la propia cuenta.
   *
   * Solo nombre y apellido: el correo esta verificado y es la identidad con la
   * que se ingresa, y el rol lo decide quien administra. Un apellido vacio se
   * guarda como `null`, no como cadena vacia, para que el resto del sitio solo
   * tenga un caso de "no hay apellido".
   */
  async actualizarPerfil(usuarioId: string, nombre: string, apellido?: string) {
    const limpio = apellido?.trim() ?? '';

    await this.prisma.usuario.update({
      where: { id: usuarioId },
      data: { nombre: nombre.trim(), apellido: limpio === '' ? null : limpio },
    });

    return this.perfil(usuarioId);
  }
}
