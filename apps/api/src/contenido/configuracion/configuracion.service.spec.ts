import { NotFoundException } from '@nestjs/common';
import type { AuditoriaService } from '../../auditoria/auditoria.service';
import type { PrismaService } from '../../prisma/prisma.service';
import { ConfiguracionService, esClavePrivada } from './configuracion.service';

type Fila = { clave: string; valor: unknown };

/** Prisma de mentira con una tabla de configuracion en memoria. */
function servicioCon(filas: Fila[]) {
  const findMany = jest.fn(({ where }: { where: { clave: { in?: string[]; notIn?: string[] } } }) =>
    Promise.resolve(
      filas.filter((fila) =>
        where.clave.in
          ? where.clave.in.includes(fila.clave)
          : !where.clave.notIn?.includes(fila.clave),
      ),
    ),
  );

  const findUnique = jest.fn(({ where }: { where: { clave: string } }) =>
    Promise.resolve(filas.find((fila) => fila.clave === where.clave) ?? null),
  );

  const prisma = { configuracion: { findMany, findUnique } } as unknown as PrismaService;
  const auditoria = { registrar: jest.fn() } as unknown as AuditoriaService;

  return new ConfiguracionService(prisma, auditoria);
}

describe('ConfiguracionService', () => {
  const filas: Fila[] = [
    { clave: 'contacto', valor: { email: 'ingenieriadesistemas@icesi.edu.co' } },
    { clave: 'notificaciones', valor: { registrosEventos: ['director@icesi.edu.co'] } },
  ];

  it('sabe cuales claves son privadas', () => {
    expect(esClavePrivada('notificaciones')).toBe(true);
    expect(esClavePrivada('contacto')).toBe(false);
  });

  // Lo importante de todo esto: el listado abierto lo pide el sitio sin sesion
  // en cada pagina, asi que no puede traer direcciones de personas.
  it('deja la clave privada fuera del listado publico', async () => {
    const publicos = await servicioCon(filas).listar();

    expect(publicos).toHaveProperty('contacto');
    expect(publicos).not.toHaveProperty('notificaciones');
  });

  it('devuelve solo las privadas en el listado del panel', async () => {
    const privados = await servicioCon(filas).listarPrivadas();

    expect(privados).toHaveProperty('notificaciones');
    expect(privados).not.toHaveProperty('contacto');
  });

  it('lee una clave publica por su nombre', async () => {
    await expect(servicioCon(filas).obtener('contacto')).resolves.toEqual({
      email: 'ingenieriadesistemas@icesi.edu.co',
    });
  });

  // Desde afuera la clave privada no existe: decir "existe pero no te la doy"
  // ya cuenta algo de lo que guarda el programa.
  it('responde como si la clave privada no existiera', async () => {
    await expect(servicioCon(filas).obtener('notificaciones')).rejects.toThrow(NotFoundException);
  });

  it('la entrega cuando quien pregunta puede ver las privadas', async () => {
    await expect(servicioCon(filas).obtener('notificaciones', true)).resolves.toEqual({
      registrosEventos: ['director@icesi.edu.co'],
    });
  });

  describe('correos de aviso', () => {
    const conValor = (valor: unknown) => servicioCon([{ clave: 'notificaciones', valor }]);

    it('normaliza, quita repetidos y descarta lo que no es un correo', async () => {
      const servicio = conValor({
        registrosEventos: [
          'Director@icesi.edu.co',
          '  asistente@icesi.edu.co  ',
          'director@icesi.edu.co',
          'no-es-un-correo',
          '',
          42,
        ],
      });

      await expect(servicio.correosDeAviso()).resolves.toEqual([
        'director@icesi.edu.co',
        'asistente@icesi.edu.co',
      ]);
    });

    it('devuelve vacio cuando la clave no existe', async () => {
      await expect(servicioCon([]).correosDeAviso()).resolves.toEqual([]);
    });

    // El valor lo escribe una persona en el panel: puede llegar con otra forma
    // y eso no puede tumbar un registro que ya quedo guardado.
    it('aguanta un valor con otra forma', async () => {
      await expect(
        conValor({ registrosEventos: 'no-es-una-lista' }).correosDeAviso(),
      ).resolves.toEqual([]);
      await expect(conValor(null).correosDeAviso()).resolves.toEqual([]);
    });
  });
});
