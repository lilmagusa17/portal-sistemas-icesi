import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { AuditoriaService } from '../../auditoria/auditoria.service';
import type { UsuarioAutenticado } from '../../comun/tipos/usuario-autenticado';
import { PrismaService } from '../../prisma/prisma.service';

/** Correos del programa que reciben los avisos del sitio. */
export const CLAVE_NOTIFICACIONES = 'notificaciones';

/**
 * Claves que no salen por las rutas abiertas.
 *
 * El resto de la configuracion es publica a proposito: el pie de pagina y la
 * ficha del programa la piden sin sesion en cada pagina. Pero `notificaciones`
 * guarda las direcciones del director y de la asistente, que son datos de
 * personas: dejarlas en el mismo diccionario que la direccion del edificio
 * seria publicar la libreta de contactos del programa.
 */
const CLAVES_PRIVADAS = new Set<string>([CLAVE_NOTIFICACIONES]);

export function esClavePrivada(clave: string): boolean {
  return CLAVES_PRIVADAS.has(clave);
}

/**
 * Ajustes del sitio en pares clave/valor: datos de contacto, redes, cifras del
 * programa. Son los textos que se repiten en varias paginas y que el programa
 * debe poder cambiar sin tocar codigo.
 */
@Injectable()
export class ConfiguracionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditoria: AuditoriaService,
  ) {}

  /** Lo que puede leer cualquiera: los ajustes que el sitio pinta. */
  listar() {
    return this.diccionario({ clave: { notIn: [...CLAVES_PRIVADAS] } });
  }

  /** Solo las claves privadas, para el panel. */
  listarPrivadas() {
    return this.diccionario({ clave: { in: [...CLAVES_PRIVADAS] } });
  }

  private async diccionario(donde: Prisma.ConfiguracionWhereInput) {
    const filas = await this.prisma.configuracion.findMany({
      where: donde,
      orderBy: { clave: 'asc' },
    });
    return Object.fromEntries(filas.map((fila) => [fila.clave, fila.valor]));
  }

  /**
   * Valor de una clave.
   *
   * Privada por omision: una clave privada pedida desde la ruta abierta
   * responde como si no existiera. Decir "existe pero no te la doy" ya cuenta
   * algo de lo que guarda el programa, y quien administra no necesita esa ruta
   * porque el panel lee el bloque completo.
   */
  async obtener(clave: string, incluirPrivadas = false) {
    const fila = await this.prisma.configuracion.findUnique({ where: { clave } });

    if (!fila || (!incluirPrivadas && esClavePrivada(clave))) {
      throw new NotFoundException(`No existe la clave de configuracion "${clave}"`);
    }

    return fila.valor;
  }

  /**
   * Correos que reciben el aviso de un registro a un evento.
   *
   * La forma del valor se interpreta aqui y no en quien manda el correo: lo
   * escribe una persona en el panel, asi que puede llegar con una fila vacia o
   * con algo que no es un correo, y nada de eso puede tumbar un registro que
   * ya quedo guardado. Lista vacia significa "no avisar", que es una forma
   * valida de operar.
   */
  async correosDeAviso(): Promise<string[]> {
    const fila = await this.prisma.configuracion.findUnique({
      where: { clave: CLAVE_NOTIFICACIONES },
    });

    const valor = (fila?.valor ?? null) as { registrosEventos?: unknown } | null;
    const lista = valor && Array.isArray(valor.registrosEventos) ? valor.registrosEventos : [];

    const correos = lista
      .filter((correo): correo is string => typeof correo === 'string')
      .map((correo) => correo.trim().toLowerCase())
      .filter((correo) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo));

    return [...new Set(correos)];
  }

  async guardar(
    clave: string,
    valor: Prisma.InputJsonValue,
    actor: UsuarioAutenticado,
    descripcion?: string,
  ) {
    const anterior = await this.prisma.configuracion.findUnique({ where: { clave } });

    const fila = await this.prisma.configuracion.upsert({
      where: { clave },
      update: { valor, ...(descripcion ? { descripcion } : {}) },
      create: { clave, valor, descripcion: descripcion ?? null },
    });

    await this.auditoria.registrar({
      actorId: actor.id,
      accion: 'configuracion.guardar',
      entidad: 'Configuracion',
      entidadId: fila.id,
      cambios: {
        clave,
        antes: (anterior?.valor ?? null) as Prisma.InputJsonValue,
        despues: valor,
      },
    });

    return fila;
  }
}
