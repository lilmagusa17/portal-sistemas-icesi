import { Injectable, NotFoundException } from '@nestjs/common';
import { Rol, Visibilidad } from '@prisma/client';
import { AuditoriaService } from '../../auditoria/auditoria.service';
import type { PaginacionDto } from '../../comun/dto/paginacion.dto';
import type { UsuarioAutenticado } from '../../comun/tipos/usuario-autenticado';
import { PrismaService } from '../../prisma/prisma.service';
import { ContenidoService } from '../base/contenido.service';
import type { ActualizarNovedadDto, CrearNovedadDto } from './novedades.dto';

const INCLUIR = {
  portada: { select: { id: true, url: true, alt: true } },
  autor: { select: { id: true, nombre: true, apellido: true } },
};

@Injectable()
export class NovedadesService extends ContenidoService {
  constructor(prismaService: PrismaService, auditoria: AuditoriaService) {
    super(prismaService.novedad, auditoria, {
      entidad: 'Novedad',
      camposBusqueda: ['titulo', 'resumen'],
      ordenarPor: 'publicadoEn',
      usaSlug: true,
      campoTitulo: 'titulo',
      usaVisibilidad: true,
      usaPublicadoEn: true,
    });
  }

  listarPublicas(paginacion: PaginacionDto) {
    return this.paginar(
      {
        estado: 'PUBLICADO',
        visibilidad: Visibilidad.PUBLICA,
        publicadoEn: { lte: new Date() },
        ...this.filtroBusqueda(paginacion.buscar),
      },
      paginacion,
      INCLUIR,
    );
  }

  /**
   * Listado para estudiantes y personal: agrega las novedades internas.
   * Un aspirante ve lo mismo que el publico.
   */
  listarParaUsuario(paginacion: PaginacionDto, usuario: UsuarioAutenticado) {
    const puedeVerInternas = usuario.rol !== Rol.ASPIRANTE;

    return this.paginar(
      {
        estado: 'PUBLICADO',
        publicadoEn: { lte: new Date() },
        ...(puedeVerInternas ? {} : { visibilidad: Visibilidad.PUBLICA }),
        ...this.filtroBusqueda(paginacion.buscar),
      },
      paginacion,
      INCLUIR,
    );
  }

  obtenerPublicaPorSlug(slug: string) {
    return this.obtenerPublicadoPorSlug(slug, INCLUIR);
  }

  /**
   * Detalle para quien tiene sesion: deja ver tambien las internas.
   *
   * Hace falta porque el detalle publico filtra por `visibilidad: PUBLICA`, asi
   * que una novedad interna daria 404 en el portal del estudiante aunque ahi
   * mismo aparezca en el listado.
   */
  async obtenerParaUsuarioPorSlug(slug: string, usuario: UsuarioAutenticado) {
    if (usuario.rol === Rol.ASPIRANTE) return this.obtenerPublicaPorSlug(slug);

    const registro = await this.delegado.findFirst({
      where: { slug, estado: 'PUBLICADO', publicadoEn: { lte: new Date() } },
      include: INCLUIR,
    });

    if (!registro) throw new NotFoundException('Novedad no encontrada');
    return registro;
  }

  crear(dto: CrearNovedadDto, actor: UsuarioAutenticado, ip?: string | null) {
    return this.crearRegistro(
      {
        titulo: dto.titulo.trim(),
        resumen: dto.resumen.trim(),
        cuerpo: dto.cuerpo ?? {},
        // `|| null` y no `?? null`: el panel manda el campo vacio cuando se
        // elige "Sin imagen", y una cadena vacia no es ninguna fila de medio.
        portadaId: dto.portadaId || null,
        visibilidad: dto.visibilidad ?? Visibilidad.PUBLICA,
        autorId: actor.id,
      },
      actor.id,
      ip,
    );
  }

  actualizar(id: string, dto: ActualizarNovedadDto, actor: UsuarioAutenticado, ip?: string | null) {
    return this.actualizarRegistro(
      id,
      {
        ...(dto.titulo ? { titulo: dto.titulo.trim() } : {}),
        ...(dto.resumen ? { resumen: dto.resumen.trim() } : {}),
        ...(dto.cuerpo ? { cuerpo: dto.cuerpo } : {}),
        ...(dto.portadaId !== undefined ? { portadaId: dto.portadaId || null } : {}),
        ...(dto.visibilidad ? { visibilidad: dto.visibilidad } : {}),
      },
      actor.id,
      ip,
    );
  }
}
