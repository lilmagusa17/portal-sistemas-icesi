import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { EstadoContenido, Modalidad, Visibilidad } from '@prisma/client';
import { AuditoriaService } from '../../auditoria/auditoria.service';
import type { PaginacionDto } from '../../comun/dto/paginacion.dto';
import type { UsuarioAutenticado } from '../../comun/tipos/usuario-autenticado';
import { PrismaService } from '../../prisma/prisma.service';
import { ContenidoService } from '../base/contenido.service';
import type { ActualizarEventoDto, CrearEventoDto, RegistrarseEventoDto } from './eventos.dto';

const INCLUIR = {
  portada: { select: { id: true, url: true, alt: true } },
  _count: { select: { registros: true } },
};

@Injectable()
export class EventosService extends ContenidoService {
  constructor(
    private readonly prismaService: PrismaService,
    auditoria: AuditoriaService,
  ) {
    super(prismaService.evento, auditoria, {
      entidad: 'Evento',
      camposBusqueda: ['titulo', 'resumen', 'lugar'],
      ordenarPor: 'inicioEn',
      usaSlug: true,
      campoTitulo: 'titulo',
      usaVisibilidad: true,
    });
  }

  /** Proximos eventos publicados, del mas cercano al mas lejano. */
  listarProximos(paginacion: PaginacionDto) {
    return this.paginar(
      {
        estado: EstadoContenido.PUBLICADO,
        visibilidad: Visibilidad.PUBLICA,
        inicioEn: { gte: new Date() },
        ...this.filtroBusqueda(paginacion.buscar),
      },
      { ...paginacion, orden: 'asc' },
      INCLUIR,
    );
  }

  listarPasados(paginacion: PaginacionDto) {
    return this.paginar(
      {
        estado: EstadoContenido.PUBLICADO,
        visibilidad: Visibilidad.PUBLICA,
        inicioEn: { lt: new Date() },
        ...this.filtroBusqueda(paginacion.buscar),
      },
      paginacion,
      INCLUIR,
    );
  }

  obtenerPublicoPorSlug(slug: string) {
    return this.obtenerPublicadoPorSlug(slug, INCLUIR);
  }

  private validarFechas(inicioEn?: Date, finEn?: Date): void {
    if (inicioEn && finEn && finEn <= inicioEn) {
      throw new BadRequestException('La fecha de cierre debe ser posterior a la de inicio');
    }
  }

  crear(dto: CrearEventoDto, actor: UsuarioAutenticado, ip?: string | null) {
    this.validarFechas(dto.inicioEn, dto.finEn);

    return this.crearRegistro(
      {
        titulo: dto.titulo.trim(),
        resumen: dto.resumen?.trim() ?? null,
        descripcion: dto.descripcion ?? {},
        inicioEn: dto.inicioEn,
        finEn: dto.finEn ?? null,
        lugar: dto.lugar?.trim() ?? null,
        modalidad: dto.modalidad ?? Modalidad.PRESENCIAL,
        cupo: dto.cupo ?? null,
        enlaceExterno: dto.enlaceExterno ?? null,
        portadaId: dto.portadaId ?? null,
        visibilidad: dto.visibilidad ?? Visibilidad.PUBLICA,
      },
      actor.id,
      ip,
    );
  }

  async actualizar(
    id: string,
    dto: ActualizarEventoDto,
    actor: UsuarioAutenticado,
    ip?: string | null,
  ) {
    const actual = (await this.obtenerPorId(id)) as { inicioEn: Date; finEn: Date | null };
    this.validarFechas(dto.inicioEn ?? actual.inicioEn, dto.finEn ?? actual.finEn ?? undefined);

    return this.actualizarRegistro(
      id,
      {
        ...(dto.titulo ? { titulo: dto.titulo.trim() } : {}),
        ...(dto.resumen !== undefined ? { resumen: dto.resumen?.trim() ?? null } : {}),
        ...(dto.descripcion ? { descripcion: dto.descripcion } : {}),
        ...(dto.inicioEn ? { inicioEn: dto.inicioEn } : {}),
        ...(dto.finEn !== undefined ? { finEn: dto.finEn ?? null } : {}),
        ...(dto.lugar !== undefined ? { lugar: dto.lugar?.trim() ?? null } : {}),
        ...(dto.modalidad ? { modalidad: dto.modalidad } : {}),
        ...(dto.cupo !== undefined ? { cupo: dto.cupo ?? null } : {}),
        ...(dto.enlaceExterno !== undefined ? { enlaceExterno: dto.enlaceExterno ?? null } : {}),
        ...(dto.portadaId !== undefined ? { portadaId: dto.portadaId || null } : {}),
        ...(dto.visibilidad ? { visibilidad: dto.visibilidad } : {}),
      },
      actor.id,
      ip,
    );
  }

  /** Registro a un evento. Un usuario autenticado no necesita escribir sus datos. */
  async registrarse(slug: string, dto: RegistrarseEventoDto, usuario?: UsuarioAutenticado) {
    const evento = (await this.obtenerPublicadoPorSlug(slug)) as {
      id: string;
      cupo: number | null;
      inicioEn: Date;
    };

    if (evento.inicioEn < new Date()) {
      throw new BadRequestException('Este evento ya ocurrio');
    }

    if (!usuario && !dto.email) {
      throw new BadRequestException('Necesitamos un correo para confirmar tu registro');
    }

    if (evento.cupo !== null) {
      const ocupados = await this.prismaService.registroEvento.count({
        where: { eventoId: evento.id },
      });
      if (ocupados >= evento.cupo) {
        throw new ConflictException('Este evento ya no tiene cupos disponibles');
      }
    }

    try {
      return await this.prismaService.registroEvento.create({
        data: {
          eventoId: evento.id,
          usuarioId: usuario?.id ?? null,
          nombreInvitado: usuario ? null : (dto.nombre?.trim() ?? null),
          emailInvitado: usuario ? null : (dto.email?.trim().toLowerCase() ?? null),
          telefonoInvitado: usuario ? null : (dto.telefono?.trim() ?? null),
        },
      });
    } catch {
      // El indice unico (evento, usuario) y (evento, correo) evita duplicados.
      throw new ConflictException('Ya tienes un registro para este evento');
    }
  }

  listarRegistros(id: string, paginacion: PaginacionDto) {
    return this.prismaService.$transaction([
      this.prismaService.registroEvento.findMany({
        where: { eventoId: id },
        include: { usuario: { select: { id: true, nombre: true, email: true } } },
        orderBy: { creadoEn: paginacion.orden },
        skip: (paginacion.pagina - 1) * paginacion.limite,
        take: paginacion.limite,
      }),
      this.prismaService.registroEvento.count({ where: { eventoId: id } }),
    ]);
  }
}
