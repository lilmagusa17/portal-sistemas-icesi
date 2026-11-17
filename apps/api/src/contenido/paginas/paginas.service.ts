import { ConflictException, Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { AuditoriaService } from '../../auditoria/auditoria.service';
import { aSlug } from '../../comun/utilidades/slug';
import type { UsuarioAutenticado } from '../../comun/tipos/usuario-autenticado';
import { PrismaService } from '../../prisma/prisma.service';
import { ContenidoService } from '../base/contenido.service';
import type { ActualizarPaginaDto, CrearPaginaDto } from './paginas.dto';

@Injectable()
export class PaginasService extends ContenidoService {
  constructor(
    private readonly prismaService: PrismaService,
    auditoria: AuditoriaService,
  ) {
    super(prismaService.pagina, auditoria, {
      entidad: 'Pagina',
      camposBusqueda: ['titulo', 'resumen'],
      ordenarPor: 'actualizadoEn',
      usaSlug: true,
      campoTitulo: 'titulo',
      usaPublicadoEn: true,
    });
  }

  obtenerPublicaPorSlug(slug: string) {
    return this.obtenerPublicadoPorSlug(slug);
  }

  private async exigirSlugLibre(slug: string, idActual?: string): Promise<void> {
    const existente = await this.prismaService.pagina.findUnique({ where: { slug } });
    if (existente && existente.id !== idActual) {
      throw new ConflictException(`Ya existe una pagina con el slug "${slug}"`);
    }
  }

  async crear(dto: CrearPaginaDto, actor: UsuarioAutenticado, ip?: string | null) {
    const slug = dto.slug ? aSlug(dto.slug) : await this.generarSlug(dto.titulo);
    if (dto.slug) await this.exigirSlugLibre(slug);

    const creada = await this.prismaService.pagina.create({
      data: {
        slug,
        titulo: dto.titulo.trim(),
        resumen: dto.resumen?.trim() ?? null,
        bloques: (dto.bloques ?? []) as Prisma.InputJsonValue,
        seoTitulo: dto.seoTitulo?.trim() ?? null,
        seoDescripcion: dto.seoDescripcion?.trim() ?? null,
        actualizadoPorId: actor.id,
      },
    });

    await this.auditoria.registrar({
      actorId: actor.id,
      accion: 'pagina.crear',
      entidad: 'Pagina',
      entidadId: creada.id,
      ip,
    });

    return creada;
  }

  async actualizar(
    id: string,
    dto: ActualizarPaginaDto,
    actor: UsuarioAutenticado,
    ip?: string | null,
  ) {
    if (dto.slug) await this.exigirSlugLibre(aSlug(dto.slug), id);

    return this.actualizarRegistro(
      id,
      {
        ...(dto.slug ? { slug: aSlug(dto.slug) } : {}),
        ...(dto.titulo ? { titulo: dto.titulo.trim() } : {}),
        ...(dto.resumen !== undefined ? { resumen: dto.resumen?.trim() ?? null } : {}),
        ...(dto.bloques ? { bloques: dto.bloques } : {}),
        ...(dto.seoTitulo !== undefined ? { seoTitulo: dto.seoTitulo?.trim() ?? null } : {}),
        ...(dto.seoDescripcion !== undefined
          ? { seoDescripcion: dto.seoDescripcion?.trim() ?? null }
          : {}),
        actualizadoPorId: actor.id,
      },
      actor.id,
      ip,
    );
  }
}
