import { Injectable } from '@nestjs/common';
import { EstadoContenido, TipoTrayectoria } from '@prisma/client';
import { AuditoriaService } from '../../auditoria/auditoria.service';
import type { PaginacionDto } from '../../comun/dto/paginacion.dto';
import type { UsuarioAutenticado } from '../../comun/tipos/usuario-autenticado';
import { PrismaService } from '../../prisma/prisma.service';
import { ContenidoService } from '../base/contenido.service';
import type { ActualizarTrayectoriaDto, CrearTrayectoriaDto } from './trayectorias.dto';

@Injectable()
export class TrayectoriasService extends ContenidoService {
  constructor(prismaService: PrismaService, auditoria: AuditoriaService) {
    super(prismaService.trayectoria, auditoria, {
      entidad: 'Trayectoria',
      camposBusqueda: ['nombre', 'descripcion'],
      ordenarPor: 'orden',
      usaSlug: true,
      campoTitulo: 'nombre',
    });
  }

  listarPublicas(paginacion: PaginacionDto, tipo?: TipoTrayectoria) {
    return this.paginar(
      {
        estado: EstadoContenido.PUBLICADO,
        ...(tipo ? { tipo } : {}),
        ...this.filtroBusqueda(paginacion.buscar),
      },
      { ...paginacion, orden: 'asc' },
      { icono: { select: { id: true, url: true, alt: true } } },
    );
  }

  crear(dto: CrearTrayectoriaDto, actor: UsuarioAutenticado, ip?: string | null) {
    return this.crearRegistro(
      {
        nombre: dto.nombre.trim(),
        tipo: dto.tipo ?? TipoTrayectoria.RUTA_CERTIFICABLE,
        descripcion: dto.descripcion.trim(),
        certificacion: dto.certificacion?.trim() ?? null,
        iconoId: dto.iconoId ?? null,
        orden: dto.orden ?? 0,
      },
      actor.id,
      ip,
    );
  }

  actualizar(
    id: string,
    dto: ActualizarTrayectoriaDto,
    actor: UsuarioAutenticado,
    ip?: string | null,
  ) {
    return this.actualizarRegistro(
      id,
      {
        ...(dto.nombre ? { nombre: dto.nombre.trim() } : {}),
        ...(dto.tipo ? { tipo: dto.tipo } : {}),
        ...(dto.descripcion ? { descripcion: dto.descripcion.trim() } : {}),
        ...(dto.certificacion !== undefined
          ? { certificacion: dto.certificacion?.trim() ?? null }
          : {}),
        ...(dto.iconoId !== undefined ? { iconoId: dto.iconoId || null } : {}),
        ...(dto.orden !== undefined ? { orden: dto.orden } : {}),
      },
      actor.id,
      ip,
    );
  }
}
