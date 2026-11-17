import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EstadoUsuario, Prisma, Rol, TipoToken } from '@prisma/client';
import { AuditoriaService } from '../auditoria/auditoria.service';
import { TokensService } from '../auth/tokens.service';
import { construirRespuestaPaginada } from '../comun/dto/paginacion.dto';
import type { Entorno } from '../config/env.validation';
import { CorreoService } from '../correo/correo.service';
import { PrismaService } from '../prisma/prisma.service';
import type {
  ActualizarUsuarioDto,
  FiltroUsuariosDto,
  InvitarUsuarioDto,
} from './dto/usuarios.dto';

const CAMPOS_PUBLICOS = {
  id: true,
  email: true,
  nombre: true,
  apellido: true,
  telefono: true,
  rol: true,
  estado: true,
  emailVerificadoEn: true,
  ultimoIngresoEn: true,
  creadoEn: true,
} satisfies Prisma.UsuarioSelect;

@Injectable()
export class UsuariosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokensService,
    private readonly correo: CorreoService,
    private readonly auditoria: AuditoriaService,
    private readonly config: ConfigService<Entorno, true>,
  ) {}

  async listar(filtro: FiltroUsuariosDto) {
    const where: Prisma.UsuarioWhereInput = {
      ...(filtro.rol ? { rol: filtro.rol } : {}),
      ...(filtro.estado ? { estado: filtro.estado } : {}),
      ...(filtro.buscar
        ? {
            OR: [
              { nombre: { contains: filtro.buscar, mode: 'insensitive' } },
              { apellido: { contains: filtro.buscar, mode: 'insensitive' } },
              { email: { contains: filtro.buscar, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [datos, total] = await this.prisma.$transaction([
      this.prisma.usuario.findMany({
        where,
        select: CAMPOS_PUBLICOS,
        orderBy: { creadoEn: filtro.orden },
        skip: (filtro.pagina - 1) * filtro.limite,
        take: filtro.limite,
      }),
      this.prisma.usuario.count({ where }),
    ]);

    return construirRespuestaPaginada(datos, total, filtro);
  }

  async obtener(id: string) {
    const usuario = await this.prisma.usuario.findUnique({
      where: { id },
      select: CAMPOS_PUBLICOS,
    });
    if (!usuario) throw new NotFoundException('Usuario no encontrado');
    return usuario;
  }

  /**
   * Crea la cuenta sin contrasena y envia una invitacion.
   * El administrador nunca define la contrasena de otra persona.
   */
  async invitar(dto: InvitarUsuarioDto, actorId: string, ip?: string | null) {
    const email = dto.email.trim().toLowerCase();

    if (await this.prisma.usuario.findUnique({ where: { email } })) {
      throw new ConflictException('Ya existe una cuenta con ese correo');
    }

    const usuario = await this.prisma.usuario.create({
      data: {
        email,
        nombre: dto.nombre.trim(),
        apellido: dto.apellido?.trim() ?? null,
        rol: dto.rol,
        estado: EstadoUsuario.INVITADO,
      },
      select: CAMPOS_PUBLICOS,
    });

    const token = await this.tokens.crearTokenUsuario(usuario.id, TipoToken.INVITACION);
    const base = this.config.get('WEB_ORIGIN', { infer: true });
    await this.correo.enviarInvitacion(
      usuario.email,
      usuario.nombre,
      `${base}/activar?token=${encodeURIComponent(token)}`,
    );

    await this.auditoria.registrar({
      actorId,
      accion: 'usuarios.invitar',
      entidad: 'Usuario',
      entidadId: usuario.id,
      cambios: { rol: dto.rol },
      ip,
    });

    return usuario;
  }

  async reenviarInvitacion(id: string, actorId: string) {
    const usuario = await this.prisma.usuario.findUnique({ where: { id } });
    if (!usuario) throw new NotFoundException('Usuario no encontrado');
    if (usuario.estado !== EstadoUsuario.INVITADO) {
      throw new BadRequestException('Esta cuenta ya fue activada');
    }

    const token = await this.tokens.crearTokenUsuario(usuario.id, TipoToken.INVITACION);
    const base = this.config.get('WEB_ORIGIN', { infer: true });
    await this.correo.enviarInvitacion(
      usuario.email,
      usuario.nombre,
      `${base}/activar?token=${encodeURIComponent(token)}`,
    );

    await this.auditoria.registrar({
      actorId,
      accion: 'usuarios.reenviar_invitacion',
      entidad: 'Usuario',
      entidadId: usuario.id,
    });
  }

  async actualizar(id: string, dto: ActualizarUsuarioDto, actorId: string, ip?: string | null) {
    const usuario = await this.prisma.usuario.findUnique({ where: { id } });
    if (!usuario) throw new NotFoundException('Usuario no encontrado');

    if (id === actorId && dto.rol && dto.rol !== usuario.rol) {
      throw new BadRequestException('No puedes cambiar tu propio rol');
    }
    if (id === actorId && dto.estado && dto.estado !== EstadoUsuario.ACTIVO) {
      throw new BadRequestException('No puedes suspender tu propia cuenta');
    }

    if (usuario.rol === Rol.ADMIN && dto.rol && dto.rol !== Rol.ADMIN) {
      await this.exigirOtroAdministrador(id);
    }
    if (usuario.rol === Rol.ADMIN && dto.estado === EstadoUsuario.SUSPENDIDO) {
      await this.exigirOtroAdministrador(id);
    }

    const actualizado = await this.prisma.usuario.update({
      where: { id },
      data: {
        ...(dto.rol ? { rol: dto.rol } : {}),
        ...(dto.estado ? { estado: dto.estado } : {}),
        ...(dto.nombre ? { nombre: dto.nombre.trim() } : {}),
        ...(dto.apellido !== undefined ? { apellido: dto.apellido?.trim() ?? null } : {}),
      },
      select: CAMPOS_PUBLICOS,
    });

    // Cambiar rol o suspender debe surtir efecto ya, no cuando venza el token.
    if (dto.rol || dto.estado === EstadoUsuario.SUSPENDIDO) {
      await this.tokens.revocarSesionesDe(id);
    }

    await this.auditoria.registrar({
      actorId,
      accion: 'usuarios.actualizar',
      entidad: 'Usuario',
      entidadId: id,
      cambios: {
        antes: { rol: usuario.rol, estado: usuario.estado },
        despues: { rol: actualizado.rol, estado: actualizado.estado },
      },
      ip,
    });

    return actualizado;
  }

  /** Suspende en lugar de borrar: las publicaciones y registros conservan su autor. */
  async suspender(id: string, actorId: string, ip?: string | null) {
    if (id === actorId) throw new BadRequestException('No puedes suspender tu propia cuenta');

    const usuario = await this.prisma.usuario.findUnique({ where: { id } });
    if (!usuario) throw new NotFoundException('Usuario no encontrado');
    if (usuario.rol === Rol.ADMIN) await this.exigirOtroAdministrador(id);

    const suspendido = await this.prisma.usuario.update({
      where: { id },
      data: { estado: EstadoUsuario.SUSPENDIDO },
      select: CAMPOS_PUBLICOS,
    });
    await this.tokens.revocarSesionesDe(id);

    await this.auditoria.registrar({
      actorId,
      accion: 'usuarios.suspender',
      entidad: 'Usuario',
      entidadId: id,
      ip,
    });

    return suspendido;
  }

  /** Evita quedarse sin ningun administrador activo. */
  private async exigirOtroAdministrador(idExcluido: string): Promise<void> {
    const otros = await this.prisma.usuario.count({
      where: {
        id: { not: idExcluido },
        rol: Rol.ADMIN,
        estado: EstadoUsuario.ACTIVO,
      },
    });

    if (otros === 0) {
      throw new BadRequestException(
        'Debe quedar al menos un administrador activo: asigna otro antes de hacer este cambio',
      );
    }
  }
}
