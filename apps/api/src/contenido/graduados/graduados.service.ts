import { Injectable } from '@nestjs/common';
import { EstadoContenido } from '@prisma/client';
import { AuditoriaService } from '../../auditoria/auditoria.service';
import type { PaginacionDto } from '../../comun/dto/paginacion.dto';
import type { UsuarioAutenticado } from '../../comun/tipos/usuario-autenticado';
import { PrismaService } from '../../prisma/prisma.service';
import { ContenidoService } from '../base/contenido.service';
import type { ActualizarGraduadoDto, CrearGraduadoDto } from './graduados.dto';

const INCLUIR = { foto: { select: { id: true, url: true, alt: true } } };

@Injectable()
export class GraduadosService extends ContenidoService {
  constructor(
    private readonly prismaService: PrismaService,
    auditoria: AuditoriaService,
  ) {
    super(prismaService.graduado, auditoria, {
      entidad: 'Graduado',
      camposBusqueda: ['nombre', 'empresa', 'cargo'],
      ordenarPor: 'orden',
    });
  }

  /** Listado publico ordenado: primero los destacados, luego por orden manual. */
  async listarPublicos(paginacion: PaginacionDto, soloDestacados = false) {
    const where = {
      estado: EstadoContenido.PUBLICADO,
      ...(soloDestacados ? { destacado: true } : {}),
      ...this.filtroBusqueda(paginacion.buscar),
    };

    const [datos, total] = await this.prismaService.$transaction([
      this.prismaService.graduado.findMany({
        where,
        include: INCLUIR,
        orderBy: [{ destacado: 'desc' }, { orden: 'asc' }, { nombre: 'asc' }],
        skip: (paginacion.pagina - 1) * paginacion.limite,
        take: paginacion.limite,
      }),
      this.prismaService.graduado.count({ where }),
    ]);

    return {
      datos,
      meta: {
        total,
        pagina: paginacion.pagina,
        limite: paginacion.limite,
        paginas: Math.max(1, Math.ceil(total / paginacion.limite)),
      },
    };
  }

  crear(dto: CrearGraduadoDto, actor: UsuarioAutenticado, ip?: string | null) {
    return this.crearRegistro(
      {
        nombre: dto.nombre.trim(),
        cargo: dto.cargo.trim(),
        empresa: dto.empresa.trim(),
        pais: dto.pais?.trim() ?? null,
        fotoId: dto.fotoId ?? null,
        enlacePerfil: dto.enlacePerfil ?? null,
        testimonio: dto.testimonio?.trim() ?? null,
        destacado: dto.destacado ?? false,
        orden: dto.orden ?? 0,
      },
      actor.id,
      ip,
    );
  }

  actualizar(
    id: string,
    dto: ActualizarGraduadoDto,
    actor: UsuarioAutenticado,
    ip?: string | null,
  ) {
    return this.actualizarRegistro(
      id,
      {
        ...(dto.nombre ? { nombre: dto.nombre.trim() } : {}),
        ...(dto.cargo ? { cargo: dto.cargo.trim() } : {}),
        ...(dto.empresa ? { empresa: dto.empresa.trim() } : {}),
        ...(dto.pais !== undefined ? { pais: dto.pais?.trim() ?? null } : {}),
        ...(dto.fotoId !== undefined ? { fotoId: dto.fotoId || null } : {}),
        ...(dto.enlacePerfil !== undefined ? { enlacePerfil: dto.enlacePerfil ?? null } : {}),
        ...(dto.testimonio !== undefined ? { testimonio: dto.testimonio?.trim() ?? null } : {}),
        ...(dto.destacado !== undefined ? { destacado: dto.destacado } : {}),
        ...(dto.orden !== undefined ? { orden: dto.orden } : {}),
      },
      actor.id,
      ip,
    );
  }
}
