import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { type Prisma, TipoMedio } from '@prisma/client';
import { AuditoriaService } from '../../auditoria/auditoria.service';
import { construirRespuestaPaginada } from '../../comun/dto/paginacion.dto';
import type { UsuarioAutenticado } from '../../comun/tipos/usuario-autenticado';
import { PrismaService } from '../../prisma/prisma.service';
import { CloudinaryService } from './cloudinary.service';
import type { ActualizarMedioDto, CrearMedioDto, FiltroMediosDto } from './medios.dto';

/**
 * Biblioteca de medios.
 *
 * Hay dos maneras de que entre un archivo y las dos terminan en la misma fila:
 *
 * - **Subido desde el panel.** El navegador lo manda directo a Cloudinary con
 *   una firma de `CloudinaryService` y despues llama aqui con la URL y el
 *   `publicId` que devolvio Cloudinary.
 * - **Registrado por URL.** Un archivo que ya esta alojado en otro lado, que
 *   es como se trabaja sin Cloudinary configurado y como entraron las fotos
 *   que el programa entrego en disco.
 *
 * La diferencia visible esta en el borrado: lo que tiene `publicId` tambien se
 * borra en Cloudinary.
 */
@Injectable()
export class MediosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditoria: AuditoriaService,
    private readonly cloudinary: CloudinaryService,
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
        bytes: dto.bytes ?? null,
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

    // El orden importa: primero la fila, despues el archivo. Si Cloudinary
    // falla queda un archivo sin usar, que cuesta centavos; al reves quedaria
    // una fila apuntando a un archivo borrado, que se ve en el sitio.
    const borradoEnCloudinary = medio.publicId
      ? await this.cloudinary.eliminar(
          medio.publicId,
          medio.tipo === TipoMedio.VIDEO ? 'video' : 'image',
        )
      : false;

    await this.auditoria.registrar({
      actorId: actor.id,
      accion: 'medio.eliminar',
      entidad: 'Medio',
      entidadId: id,
      cambios: { publicId: medio.publicId, borradoEnCloudinary },
    });
  }
}
