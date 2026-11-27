import { BadRequestException, ConflictException, Injectable, Logger } from '@nestjs/common';
import { EstadoContenido, Modalidad, Visibilidad } from '@prisma/client';
import { AuditoriaService } from '../../auditoria/auditoria.service';
import type { PaginacionDto } from '../../comun/dto/paginacion.dto';
import type { UsuarioAutenticado } from '../../comun/tipos/usuario-autenticado';
import { CorreoService } from '../../correo/correo.service';
import { PrismaService } from '../../prisma/prisma.service';
import { ContenidoService } from '../base/contenido.service';
import { ConfiguracionService } from '../configuracion/configuracion.service';
import type { ActualizarEventoDto, CrearEventoDto, RegistrarseEventoDto } from './eventos.dto';

const INCLUIR = {
  portada: { select: { id: true, url: true, alt: true } },
  _count: { select: { registros: true } },
};

/** Fecha y hora del evento en palabras, en la zona de Cali. */
const CUANDO = new Intl.DateTimeFormat('es-CO', {
  timeZone: 'America/Bogota',
  dateStyle: 'full',
  timeStyle: 'short',
});

@Injectable()
export class EventosService extends ContenidoService {
  private readonly logger = new Logger(EventosService.name);

  constructor(
    private readonly prismaService: PrismaService,
    private readonly correo: CorreoService,
    private readonly configuracion: ConfiguracionService,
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
        // `|| null` y no `?? null`: el panel manda el campo vacio cuando se
        // elige "Sin imagen", y una cadena vacia no es ninguna fila de medio.
        portadaId: dto.portadaId || null,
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

  /**
   * Registro a un evento. Un usuario autenticado no necesita escribir sus datos.
   *
   * Quien se registra sin cuenta deja nombre y correo, asi que tiene que
   * autorizar el tratamiento de esos datos (Ley 1581 de 2012). La casilla se
   * exige aqui y no solo en el formulario: el servidor no puede confiar en que
   * llego marcada.
   */
  async registrarse(slug: string, dto: RegistrarseEventoDto, usuario?: UsuarioAutenticado) {
    const evento = (await this.obtenerPublicadoPorSlug(slug)) as {
      id: string;
      slug: string;
      titulo: string;
      cupo: number | null;
      inicioEn: Date;
      lugar: string | null;
    };

    if (evento.inicioEn < new Date()) {
      throw new BadRequestException('Este evento ya ocurrió');
    }

    if (!usuario) {
      if (!dto.email) {
        throw new BadRequestException('Necesitamos un correo para confirmar tu registro');
      }
      if (!dto.nombre?.trim()) {
        throw new BadRequestException('Necesitamos tu nombre para el registro');
      }
      if (!dto.autorizaDatos) {
        throw new BadRequestException(
          'Necesitamos tu autorización para tratar tus datos personales',
        );
      }
    }

    if (evento.cupo !== null) {
      const ocupados = await this.prismaService.registroEvento.count({
        where: { eventoId: evento.id },
      });
      if (ocupados >= evento.cupo) {
        throw new ConflictException('Este evento ya no tiene cupos disponibles');
      }
    }

    let registro;
    try {
      registro = await this.prismaService.registroEvento.create({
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

    // El registro ya quedo guardado: si el correo falla se anota en el log y la
    // respuesta sigue siendo un exito. Perder el acuse de recibo es molesto;
    // perder el cupo porque Resend esta caido, peor.
    const destinatario = usuario?.email ?? dto.email?.trim().toLowerCase();
    if (destinatario) {
      try {
        await this.correo.enviarConfirmacionEvento(
          destinatario,
          usuario?.nombre ?? dto.nombre?.trim() ?? 'Hola',
          {
            titulo: evento.titulo,
            slug: evento.slug,
            cuando: CUANDO.format(evento.inicioEn),
            lugar: evento.lugar,
          },
        );
      } catch (error) {
        this.logger.error(`No se pudo confirmar el registro a ${evento.slug}`, error as Error);
      }
    }

    // Aviso al programa, aparte del acuse a quien se registro: son dos correos
    // distintos y que falle uno no tiene por que tumbar el otro. A quien le
    // llega sale de los ajustes, no de una direccion escrita aqui.
    try {
      const correos = await this.configuracion.correosDeAviso();
      if (correos.length > 0) {
        const registros = await this.prismaService.registroEvento.count({
          where: { eventoId: evento.id },
        });

        await this.correo.enviarAvisoDeRegistro(
          correos,
          {
            titulo: evento.titulo,
            slug: evento.slug,
            cuando: CUANDO.format(evento.inicioEn),
            registros,
          },
          {
            nombre: usuario?.nombre ?? dto.nombre?.trim() ?? 'Sin nombre',
            email: destinatario ?? 'Sin correo',
            telefono: usuario ? null : (dto.telefono?.trim() ?? null),
          },
        );
      }
    } catch (error) {
      this.logger.error(`No se pudo avisar del registro a ${evento.slug}`, error as Error);
    }

    return registro;
  }

  /** Registros de quien esta en sesion, para su portal. */
  misRegistros(usuario: UsuarioAutenticado) {
    return this.prismaService.registroEvento.findMany({
      where: { usuarioId: usuario.id },
      orderBy: { evento: { inicioEn: 'asc' } },
      select: {
        id: true,
        creadoEn: true,
        asistio: true,
        evento: {
          select: {
            slug: true,
            titulo: true,
            inicioEn: true,
            finEn: true,
            lugar: true,
            modalidad: true,
          },
        },
      },
    });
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
