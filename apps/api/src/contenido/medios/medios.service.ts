import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { AuditoriaService } from '../../auditoria/auditoria.service';
import { construirRespuestaPaginada } from '../../comun/dto/paginacion.dto';
import type { UsuarioAutenticado } from '../../comun/tipos/usuario-autenticado';
import { PrismaService } from '../../prisma/prisma.service';
import type { ActualizarMedioDto, CrearMedioDto, FiltroMediosDto } from './medios.dto';

/**
 * Biblioteca de medios.
 *
 * En esta fase los archivos ya estan alojados y aqui solo se registra su URL.
 * La subida directa con Cloudinary entra en la Fase 9 y reemplaza unicamente
 * la forma de crear el registro, no su estructura.
 */
@Injectable()
export class MediosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditoria: AuditoriaService,
  ) {}

  async listar(filtro: FiltroMediosDto) {
    const where: Prisma.MedioWhereInput = {
      ...(filtro.tipo ? { tipo: filtro.tipo } : {}),
      ...(filtro.buscar
        ? {
            OR: [
              { alt: { contains: filtro.buscar, mode: 'insensitive' } },
              { credito: { contains: filtro.buscar, mode: 'insensitive' } },
              { tags: { has: filtro.buscar } },
            ],
          }
        : {}),
    };

    const [datos, total] = await this.prisma.$transaction([
      this.prisma.medio.findMany({
        where,
        orderBy: { creadoEn: filtro.orden },
        skip: (filtro.pagina - 1) * filtro.limite,
        take: filtro.limite,
      }),
      this.prisma.medio.count({ where }),
    ]);

    return construirRespuestaPaginada(datos, total, filtro);
  }

  async crear(dto: CrearMedioDto, actor: UsuarioAutenticado, ip?: string | null) {
    const medio = await this.prisma.medio.create({
      data: {
        url: dto.url,
        tipo: dto.tipo,
        alt: dto.alt.trim(),
        credito: dto.credito?.trim() ?? null,
        publicId: dto.publicId ?? null,
        ancho: dto.ancho ?? null,
        alto: dto.alto ?? null,
        duracionSegundos: dto.duracionSegundos ?? null,
        tags: dto.tags ?? [],
        creadoPorId: actor.id,
      },
    });

    await this.auditoria.registrar({
      actorId: actor.id,
      accion: 'medio.crear',
      entidad: 'Medio',
      entidadId: medio.id,
      ip,
    });

    return medio;
  }

  async actualizar(id: string, dto: ActualizarMedioDto, actor: UsuarioAutenticado) {
    await this.obtener(id);

    const medio = await this.prisma.medio.update({
      where: { id },
      data: {
        ...(dto.alt ? { alt: dto.alt.trim() } : {}),
        ...(dto.credito !== undefined ? { credito: dto.credito?.trim() ?? null } : {}),
        ...(dto.tags ? { tags: dto.tags } : {}),
      },
    });

    await this.auditoria.registrar({
      actorId: actor.id,
      accion: 'medio.actualizar',
      entidad: 'Medio',
      entidadId: id,
    });

    return medio;
  }

  async obtener(id: string) {
    const medio = await this.prisma.medio.findUnique({ where: { id } });
    if (!medio) throw new NotFoundException('Medio no encontrado');
    return medio;
  }

  /** Solo deja borrar lo que ningun contenido este usando. */
  async eliminar(id: string, actor: UsuarioAutenticado) {
    const medio = await this.prisma.medio.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            portadaNovedad: true,
            portadaEvento: true,
            fotoGraduado: true,
            itemsGaleria: true,
            iconoRuta: true,
            fotosDeUsuario: true,
          },
        },
      },
    });

    if (!medio) throw new NotFoundException('Medio no encontrado');

    const usos = Object.values(medio._count).reduce((suma, valor) => suma + valor, 0);
    if (usos > 0) {
      throw new BadRequestException(
        `Este archivo esta en uso en ${usos} lugar(es). Quitalo de ahi antes de borrarlo.`,
      );
    }

    await this.prisma.medio.delete({ where: { id } });
    await this.auditoria.registrar({
      actorId: actor.id,
      accion: 'medio.eliminar',
      entidad: 'Medio',
      entidadId: id,
    });
  }
}
