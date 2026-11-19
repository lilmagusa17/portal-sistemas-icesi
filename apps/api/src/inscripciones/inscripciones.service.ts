import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { EstadoInscripcion, Prisma } from '@prisma/client';
import { AuditoriaService } from '../auditoria/auditoria.service';
import { construirRespuestaPaginada, type PaginacionDto } from '../comun/dto/paginacion.dto';
import type { UsuarioAutenticado } from '../comun/tipos/usuario-autenticado';
import { CorreoService } from '../correo/correo.service';
import { PrismaService } from '../prisma/prisma.service';
import type {
  CambiarEstadoInscripcionDto,
  CrearInscripcionDto,
  FiltroInscripcionesDto,
  PublicarFormularioDto,
} from './dto/inscripciones.dto';
import {
  camposDelEsquema,
  esquemaFormulario,
  leerEsquema,
  validarRespuestas,
} from './esquema-formulario';

/** Clave de configuracion con la convocatoria vigente y si esta abierta. */
const CLAVE_CONFIGURACION = 'inscripciones';

type AjustesInscripcion = {
  convocatoria?: string;
  abierta?: boolean;
  mensajeCierre?: string;
};

@Injectable()
export class InscripcionesService {
  private readonly logger = new Logger(InscripcionesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditoria: AuditoriaService,
    private readonly correo: CorreoService,
  ) {}

  /**
   * Convocatoria por defecto cuando no hay ninguna configurada: el periodo
   * siguiente al actual. Entre enero y junio se inscribe para el segundo
   * semestre del mismo ano; de julio en adelante, para el primero del que
   * viene.
   */
  private convocatoriaPorDefecto(hoy = new Date()): string {
    const mes = hoy.getMonth() + 1;
    return mes <= 6 ? `${hoy.getFullYear()}-2` : `${hoy.getFullYear() + 1}-1`;
  }

  private async ajustes(): Promise<AjustesInscripcion> {
    const fila = await this.prisma.configuracion.findUnique({
      where: { clave: CLAVE_CONFIGURACION },
    });
    return (fila?.valor as AjustesInscripcion | undefined) ?? {};
  }

  /** Formulario publicado, con su version y el estado de la convocatoria. */
  async formularioActivo() {
    const formulario = await this.prisma.formularioInscripcion.findFirst({
      where: { activo: true },
      orderBy: { version: 'desc' },
    });

    if (!formulario) {
      throw new NotFoundException('Todavía no hay un formulario de inscripción publicado');
    }

    const ajustes = await this.ajustes();

    return {
      version: formulario.version,
      titulo: formulario.titulo,
      descripcion: formulario.descripcion,
      // Se lee con el esquema para no publicar un formulario mal definido.
      esquema: leerEsquema(formulario.esquema),
      convocatoria: ajustes.convocatoria ?? this.convocatoriaPorDefecto(),
      abierta: ajustes.abierta ?? true,
      mensajeCierre: ajustes.mensajeCierre ?? null,
    };
  }

  /**
   * Cuestionario vigente tal como esta guardado, para el editor del panel.
   *
   * A diferencia de `formularioActivo`, aqui el esquema no se valida al leer:
   * si quedo mal definido hay que poder abrirlo y corregirlo, no recibir un
   * error que deja el editor vacio.
   */
  async formularioParaEditar() {
    const formulario = await this.prisma.formularioInscripcion.findFirst({
      where: { activo: true },
      orderBy: { version: 'desc' },
      select: {
        version: true,
        titulo: true,
        descripcion: true,
        esquema: true,
        actualizadoEn: true,
      },
    });

    const ajustes = await this.ajustes();

    return {
      formulario,
      convocatoria: ajustes.convocatoria ?? this.convocatoriaPorDefecto(),
      abierta: ajustes.abierta ?? true,
      mensajeCierre: ajustes.mensajeCierre ?? null,
      versiones: await this.prisma.formularioInscripcion.count(),
    };
  }

  /**
   * Publica una version nueva del cuestionario.
   *
   * Nunca se edita la version vigente: las inscripciones ya enviadas apuntan al
   * formulario con el que se llenaron y cambiarlo bajo sus pies dejaria
   * respuestas sin pregunta. Publicar crea la version siguiente y desactiva la
   * anterior, que queda como historia.
   */
  async publicarFormulario(
    dto: PublicarFormularioDto,
    actor: UsuarioAutenticado,
    ip?: string | null,
  ) {
    const revisado = esquemaFormulario.safeParse(dto.esquema);
    if (!revisado.success) {
      throw new BadRequestException(
        revisado.error.issues.map(
          (problema) => `${problema.path.join('.') || 'esquema'}: ${problema.message}`,
        ),
      );
    }

    // El id de cada campo es la clave con la que se guarda la respuesta: dos
    // campos con el mismo id escribirian en la misma propiedad del Json.
    const ids = camposDelEsquema(revisado.data).map((campo) => campo.id);
    const repetidos = [...new Set(ids.filter((id, indice) => ids.indexOf(id) !== indice))];
    if (repetidos.length > 0) {
      throw new BadRequestException(`Hay ids de campo repetidos: ${repetidos.join(', ')}`);
    }

    const ultima = await this.prisma.formularioInscripcion.aggregate({ _max: { version: true } });
    const version = (ultima._max.version ?? 0) + 1;

    const [, creado] = await this.prisma.$transaction([
      this.prisma.formularioInscripcion.updateMany({
        where: { activo: true },
        data: { activo: false },
      }),
      this.prisma.formularioInscripcion.create({
        data: {
          version,
          titulo: dto.titulo.trim(),
          descripcion: dto.descripcion?.trim() ?? null,
          esquema: revisado.data,
          activo: true,
        },
        select: { id: true, version: true, titulo: true, activo: true },
      }),
    ]);

    await this.auditoria.registrar({
      actorId: actor.id,
      accion: 'inscripcion.publicarFormulario',
      entidad: 'FormularioInscripcion',
      entidadId: creado.id,
      cambios: { version, campos: ids.length },
      ip,
    });

    return creado;
  }

  /** Correo de la persona, tomado del primer campo de tipo email del esquema. */
  private correoDeLasRespuestas(
    esquema: ReturnType<typeof leerEsquema>,
    respuestas: Record<string, string | number | boolean>,
  ): string | null {
    const campo = camposDelEsquema(esquema).find((c) => c.tipo === 'email');
    if (!campo) return null;
    const valor = respuestas[campo.id];
    return typeof valor === 'string' ? valor.toLowerCase() : null;
  }

  private nombreDeLasRespuestas(respuestas: Record<string, string | number | boolean>): string {
    const nombre = respuestas['nombre'];
    return typeof nombre === 'string' && nombre.trim() ? nombre.trim() : 'Hola';
  }

  /**
   * Registra una inscripcion desde el sitio publico.
   *
   * La autorizacion de tratamiento de datos se exige aqui y no solo en el
   * formulario: sin ella la Ley 1581 no permite guardar nada, asi que el
   * servidor no puede confiar en que la casilla llego marcada.
   */
  async crear(dto: CrearInscripcionDto, usuario?: UsuarioAutenticado, ip?: string | null) {
    if (!dto.autorizaDatos) {
      throw new BadRequestException('Necesitamos tu autorización para tratar tus datos personales');
    }

    const formulario = await this.formularioActivo();

    if (!formulario.abierta) {
      throw new ConflictException(
        formulario.mensajeCierre ?? 'Las inscripciones están cerradas por ahora',
      );
    }

    const respuestas = validarRespuestas(formulario.esquema, dto.respuestas);
    const correo = this.correoDeLasRespuestas(formulario.esquema, respuestas);

    // Una persona por convocatoria: evita que un doble clic o un reenvio del
    // formulario llene la bandeja de admisiones con la misma inscripcion.
    const duplicada = await this.prisma.inscripcion.findFirst({
      where: {
        convocatoria: formulario.convocatoria,
        ...(usuario
          ? { aspiranteId: usuario.id }
          : correo
            ? { respuestas: { path: ['email'], equals: correo } }
            : {}),
      },
      select: { id: true },
    });

    if (duplicada && (usuario || correo)) {
      throw new ConflictException('Ya tenemos una inscripción tuya para esta convocatoria');
    }

    const fila = await this.prisma.inscripcion.create({
      data: {
        formulario: { connect: { version: formulario.version } },
        ...(usuario ? { aspirante: { connect: { id: usuario.id } } } : {}),
        convocatoria: formulario.convocatoria,
        respuestas,
        canal: dto.canal?.trim() ?? null,
        autorizaDatos: true,
      },
      select: { id: true, estado: true, convocatoria: true, creadoEn: true },
    });

    await this.auditoria.registrar({
      actorId: usuario?.id ?? null,
      accion: 'inscripcion.crear',
      entidad: 'Inscripcion',
      entidadId: fila.id,
      cambios: { convocatoria: fila.convocatoria, conSesion: Boolean(usuario) },
      ip,
    });

    // La inscripcion ya quedo guardada, asi que un fallo de correo no puede
    // tumbar la respuesta: el aspirante llenaria el formulario otra vez y se
    // llevaria un 409 por duplicado.
    const destinatario = usuario?.email ?? correo;
    if (destinatario) {
      try {
        await this.correo.enviarConfirmacionInscripcion(
          destinatario,
          this.nombreDeLasRespuestas(respuestas),
          fila.convocatoria,
        );
      } catch (error) {
        this.logger.error(`No se pudo confirmar la inscripcion ${fila.id}`, error as Error);
      }
    }

    return fila;
  }

  /** Inscripciones de quien esta en sesion. El aspirante solo ve las suyas. */
  async mias(usuario: UsuarioAutenticado) {
    return this.prisma.inscripcion.findMany({
      where: { aspiranteId: usuario.id },
      orderBy: { creadoEn: 'desc' },
      select: {
        id: true,
        estado: true,
        convocatoria: true,
        respuestas: true,
        creadoEn: true,
        actualizadoEn: true,
        formulario: { select: { version: true, titulo: true } },
      },
    });
  }

  async listarAdmin(filtro: FiltroInscripcionesDto) {
    const where: Prisma.InscripcionWhereInput = {
      ...(filtro.estado ? { estado: filtro.estado } : {}),
      ...(filtro.convocatoria ? { convocatoria: filtro.convocatoria } : {}),
    };

    const [datos, total] = await this.prisma.$transaction([
      this.prisma.inscripcion.findMany({
        where,
        orderBy: { creadoEn: filtro.orden },
        skip: (filtro.pagina - 1) * filtro.limite,
        take: filtro.limite,
        select: {
          id: true,
          estado: true,
          convocatoria: true,
          canal: true,
          respuestas: true,
          creadoEn: true,
          aspirante: { select: { id: true, email: true, nombre: true } },
        },
      }),
      this.prisma.inscripcion.count({ where }),
    ]);

    return construirRespuestaPaginada(datos, total, filtro as PaginacionDto);
  }

  async obtener(id: string) {
    const fila = await this.prisma.inscripcion.findUnique({
      where: { id },
      include: {
        formulario: { select: { version: true, titulo: true, esquema: true } },
        aspirante: { select: { id: true, email: true, nombre: true, apellido: true } },
      },
    });

    if (!fila) throw new NotFoundException('Inscripción no encontrada');
    return fila;
  }

  async cambiarEstado(
    id: string,
    dto: CambiarEstadoInscripcionDto,
    actor: UsuarioAutenticado,
    ip?: string | null,
  ) {
    const anterior = await this.prisma.inscripcion.findUnique({
      where: { id },
      select: { estado: true },
    });
    if (!anterior) throw new NotFoundException('Inscripción no encontrada');

    const fila = await this.prisma.inscripcion.update({
      where: { id },
      data: {
        estado: dto.estado,
        ...(dto.notasInternas !== undefined ? { notasInternas: dto.notasInternas } : {}),
      },
      select: { id: true, estado: true, actualizadoEn: true },
    });

    await this.auditoria.registrar({
      actorId: actor.id,
      accion: 'inscripcion.cambiarEstado',
      entidad: 'Inscripcion',
      entidadId: id,
      cambios: { de: anterior.estado, a: dto.estado },
      ip,
    });

    return fila;
  }

  /** Cifras por estado para el panel. */
  async resumen(convocatoria?: string) {
    const agrupado = await this.prisma.inscripcion.groupBy({
      by: ['estado'],
      where: convocatoria ? { convocatoria } : {},
      _count: { _all: true },
    });

    const porEstado = Object.fromEntries(
      Object.values(EstadoInscripcion).map((estado) => [estado, 0]),
    ) as Record<EstadoInscripcion, number>;

    for (const fila of agrupado) porEstado[fila.estado] = fila._count._all;

    return {
      convocatoria: convocatoria ?? null,
      total: Object.values(porEstado).reduce((suma, n) => suma + n, 0),
      porEstado,
    };
  }
}
