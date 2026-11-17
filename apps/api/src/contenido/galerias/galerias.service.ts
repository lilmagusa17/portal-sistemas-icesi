import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { EstadoContenido } from '@prisma/client';
import { AuditoriaService } from '../../auditoria/auditoria.service';
import type { PaginacionDto } from '../../comun/dto/paginacion.dto';
import type { UsuarioAutenticado } from '../../comun/tipos/usuario-autenticado';
import { PrismaService } from '../../prisma/prisma.service';
import { ContenidoService } from '../base/contenido.service';
import type { ActualizarGaleriaDto, AgregarItemDto, CrearGaleriaDto } from './galerias.dto';

const INCLUIR_ITEMS = {
  items: {
    orderBy: { orden: 'asc' as const },
    include: { medio: true },
  },
};

@Injectable()
export class GaleriasService extends ContenidoService {
  constructor(
    private readonly prismaService: PrismaService,
    auditoria: AuditoriaService,
  ) {
    super(prismaService.galeria, auditoria, {
      entidad: 'Galeria',
      camposBusqueda: ['titulo', 'descripcion'],
      ordenarPor: 'orden',
      usaSlug: true,
      campoTitulo: 'titulo',
    });
  }

  listarPublicas(paginacion: PaginacionDto) {
    return this.paginar(
      {
        estado: EstadoContenido.PUBLICADO,
        ...this.filtroBusqueda(paginacion.buscar),
      },
      { ...paginacion, orden: 'asc' },
      { items: { orderBy: { orden: 'asc' }, take: 1, include: { medio: true } } },
    );
  }

  obtenerPublicaPorSlug(slug: string) {
    return this.obtenerPublicadoPorSlug(slug, INCLUIR_ITEMS);
  }

  obtenerParaEditar(id: string) {
    return this.obtenerPorId(id, INCLUIR_ITEMS);
  }

  crear(dto: CrearGaleriaDto, actor: UsuarioAutenticado, ip?: string | null) {
    return this.crearRegistro(
      {
        titulo: dto.titulo.trim(),
        descripcion: dto.descripcion?.trim() ?? null,
        orden: dto.orden ?? 0,
      },
      actor.id,
      ip,
    );
  }

  actualizar(id: string, dto: ActualizarGaleriaDto, actor: UsuarioAutenticado, ip?: string | null) {
    return this.actualizarRegistro(
      id,
      {
        ...(dto.titulo ? { titulo: dto.titulo.trim() } : {}),
        ...(dto.descripcion !== undefined ? { descripcion: dto.descripcion?.trim() ?? null } : {}),
        ...(dto.orden !== undefined ? { orden: dto.orden } : {}),
      },
      actor.id,
      ip,
    );
  }

  async agregarItem(galeriaId: string, dto: AgregarItemDto, actor: UsuarioAutenticado) {
    await this.obtenerPorId(galeriaId);

    const medio = await this.prismaService.medio.findUnique({ where: { id: dto.medioId } });
    if (!medio) throw new NotFoundException('El medio no existe');

    const repetido = await this.prismaService.itemGaleria.findUnique({
      where: { galeriaId_medioId: { galeriaId, medioId: dto.medioId } },
    });
    if (repetido) throw new ConflictException('Ese archivo ya está en la galería');

    const item = await this.prismaService.itemGaleria.create({
      data: {
        galeriaId,
        medioId: dto.medioId,
        titulo: dto.titulo?.trim() ?? null,
        descripcion: dto.descripcion?.trim() ?? null,
        orden: dto.orden ?? 0,
      },
      include: { medio: true },
    });

    await this.auditoria.registrar({
      actorId: actor.id,
      accion: 'galeria.agregar_item',
      entidad: 'Galeria',
      entidadId: galeriaId,
      cambios: { medioId: dto.medioId },
    });

    return item;
  }

  async quitarItem(galeriaId: string, itemId: string, actor: UsuarioAutenticado) {
    const item = await this.prismaService.itemGaleria.findFirst({
      where: { id: itemId, galeriaId },
    });
    if (!item) throw new NotFoundException('El elemento no está en esta galería');

    await this.prismaService.itemGaleria.delete({ where: { id: itemId } });

    await this.auditoria.registrar({
      actorId: actor.id,
      accion: 'galeria.quitar_item',
      entidad: 'Galeria',
      entidadId: galeriaId,
      cambios: { itemId },
    });
  }

  /** Reordena en una sola transaccion: la galeria nunca queda a medias. */
  async reordenar(galeriaId: string, idsEnOrden: string[], actor: UsuarioAutenticado) {
    const items = await this.prismaService.itemGaleria.findMany({ where: { galeriaId } });
    const conocidos = new Set(items.map((item) => item.id));

    if (idsEnOrden.length !== items.length || idsEnOrden.some((id) => !conocidos.has(id))) {
      throw new ConflictException('La lista debe incluir exactamente los elementos de la galería');
    }

    await this.prismaService.$transaction(
      idsEnOrden.map((id, indice) =>
        this.prismaService.itemGaleria.update({ where: { id }, data: { orden: indice } }),
      ),
    );

    await this.auditoria.registrar({
      actorId: actor.id,
      accion: 'galeria.reordenar',
      entidad: 'Galeria',
      entidadId: galeriaId,
    });

    return this.obtenerParaEditar(galeriaId);
  }
}
