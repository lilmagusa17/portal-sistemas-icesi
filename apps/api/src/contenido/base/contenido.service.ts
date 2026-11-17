import { NotFoundException } from '@nestjs/common';
import { EstadoContenido, type Prisma } from '@prisma/client';
import { AuditoriaService } from '../../auditoria/auditoria.service';
import { construirRespuestaPaginada, type PaginacionDto } from '../../comun/dto/paginacion.dto';
import { slugUnico } from '../../comun/utilidades/slug';

/**
 * Superficie minima de un delegado de Prisma.
 *
 * Los delegados generados tienen tipos distintos por modelo y no comparten una
 * interfaz comun, asi que el CRUD generico trabaja contra esta forma reducida.
 * Cada servicio concreto expone metodos tipados hacia afuera.
 */
export type DelegadoPrisma = {
  findMany(args?: unknown): Promise<unknown[]>;
  findUnique(args: unknown): Promise<unknown>;
  findFirst(args: unknown): Promise<unknown>;
  create(args: unknown): Promise<unknown>;
  update(args: unknown): Promise<unknown>;
  count(args?: unknown): Promise<number>;
};

export type OpcionesContenido = {
  /** Nombre del modelo, usado en mensajes y auditoria. */
  entidad: string;
  /** Campos de texto donde busca el parametro `buscar`. */
  camposBusqueda: string[];
  /** Orden por defecto de los listados. */
  ordenarPor: string;
  /** El modelo tiene columna `slug`. */
  usaSlug?: boolean;
  /** Campo del que se deriva el slug. */
  campoTitulo?: string;
  /** El modelo tiene columna `visibilidad`. */
  usaVisibilidad?: boolean;
  /** El modelo tiene columna `publicadoEn` que se sella al publicar. */
  usaPublicadoEn?: boolean;
};

export abstract class ContenidoService {
  protected constructor(
    protected readonly delegado: DelegadoPrisma,
    protected readonly auditoria: AuditoriaService,
    protected readonly opciones: OpcionesContenido,
  ) {}

  protected filtroBusqueda(buscar?: string): Prisma.JsonObject {
    if (!buscar) return {};
    return {
      OR: this.opciones.camposBusqueda.map((campo) => ({
        [campo]: { contains: buscar, mode: 'insensitive' },
      })),
    };
  }

  /** Listado para el sitio publico: solo lo publicado y de visibilidad publica. */
  async listarPublico(paginacion: PaginacionDto, extra: Record<string, unknown> = {}) {
    const where = {
      estado: EstadoContenido.PUBLICADO,
      ...(this.opciones.usaVisibilidad ? { visibilidad: 'PUBLICA' } : {}),
      ...this.filtroBusqueda(paginacion.buscar),
      ...extra,
    };

    return this.paginar(where, paginacion);
  }

  /** Listado del panel: incluye borradores y archivados. */
  async listarAdmin(
    paginacion: PaginacionDto,
    extra: Record<string, unknown> = {},
    incluir?: Record<string, unknown>,
  ) {
    const where = { ...this.filtroBusqueda(paginacion.buscar), ...extra };
    return this.paginar(where, paginacion, incluir);
  }

  protected async paginar(
    where: Record<string, unknown>,
    paginacion: PaginacionDto,
    incluir?: Record<string, unknown>,
  ) {
    const [datos, total] = await Promise.all([
      this.delegado.findMany({
        where,
        orderBy: { [this.opciones.ordenarPor]: paginacion.orden },
        skip: (paginacion.pagina - 1) * paginacion.limite,
        take: paginacion.limite,
        ...(incluir ? { include: incluir } : {}),
      }),
      this.delegado.count({ where }),
    ]);

    return construirRespuestaPaginada(datos, total, paginacion);
  }

  async obtenerPorId(id: string, incluir?: Record<string, unknown>) {
    const registro = await this.delegado.findUnique({
      where: { id },
      ...(incluir ? { include: incluir } : {}),
    });
    if (!registro) throw new NotFoundException(`${this.opciones.entidad} no encontrado`);
    return registro;
  }

  /** Busca por slug exigiendo que este publicado (uso del sitio publico). */
  async obtenerPublicadoPorSlug(slug: string, incluir?: Record<string, unknown>) {
    const registro = await this.delegado.findFirst({
      where: {
        slug,
        estado: EstadoContenido.PUBLICADO,
        ...(this.opciones.usaVisibilidad ? { visibilidad: 'PUBLICA' } : {}),
      },
      ...(incluir ? { include: incluir } : {}),
    });
    if (!registro) throw new NotFoundException(`${this.opciones.entidad} no encontrado`);
    return registro;
  }

  protected async generarSlug(titulo: string): Promise<string> {
    return slugUnico(titulo, async (candidato) => {
      const existente = await this.delegado.findUnique({ where: { slug: candidato } });
      return existente !== null;
    });
  }

  protected async crearRegistro(
    datos: Record<string, unknown>,
    actorId: string,
    ip?: string | null,
  ) {
    const valorTitulo = this.opciones.campoTitulo ? datos[this.opciones.campoTitulo] : undefined;
    const titulo = typeof valorTitulo === 'string' ? valorTitulo : '';

    const conSlug =
      this.opciones.usaSlug && this.opciones.campoTitulo
        ? { ...datos, slug: await this.generarSlug(titulo) }
        : datos;

    const creado = (await this.delegado.create({ data: conSlug })) as { id: string };

    await this.auditoria.registrar({
      actorId,
      accion: `${this.opciones.entidad.toLowerCase()}.crear`,
      entidad: this.opciones.entidad,
      entidadId: creado.id,
      ip,
    });

    return creado;
  }

  protected async actualizarRegistro(
    id: string,
    datos: Record<string, unknown>,
    actorId: string,
    ip?: string | null,
  ) {
    await this.obtenerPorId(id);

    const actualizado = await this.delegado.update({ where: { id }, data: datos });

    await this.auditoria.registrar({
      actorId,
      accion: `${this.opciones.entidad.toLowerCase()}.actualizar`,
      entidad: this.opciones.entidad,
      entidadId: id,
      cambios: datos as Prisma.InputJsonValue,
      ip,
    });

    return actualizado;
  }

  /**
   * Publicar y archivar en vez de borrar: el contenido no se pierde y el
   * historial de auditoria sigue apuntando a algo que existe.
   */
  async cambiarEstado(id: string, estado: EstadoContenido, actorId: string, ip?: string | null) {
    await this.obtenerPorId(id);

    const datos: Record<string, unknown> = { estado };
    if (estado === EstadoContenido.PUBLICADO && this.opciones.usaPublicadoEn) {
      datos['publicadoEn'] = new Date();
    }

    const actualizado = await this.delegado.update({ where: { id }, data: datos });

    await this.auditoria.registrar({
      actorId,
      accion: `${this.opciones.entidad.toLowerCase()}.${estado.toLowerCase()}`,
      entidad: this.opciones.entidad,
      entidadId: id,
      ip,
    });

    return actualizado;
  }
}
