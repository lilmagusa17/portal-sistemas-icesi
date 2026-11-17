import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { TipoToken, Usuario } from '@prisma/client';
import { createHash, randomBytes } from 'node:crypto';
import type { Entorno } from '../config/env.validation';
import type { CargaUtilToken } from '../comun/tipos/usuario-autenticado';
import { PrismaService } from '../prisma/prisma.service';

export const COOKIE_ACCESO = 'acceso';
export const COOKIE_REFRESCO = 'refresco';
export const RUTA_COOKIE_REFRESCO = '/api/v1/auth';

const HORA = 60 * 60 * 1000;
const DIA = 24 * HORA;

/** Vigencia de cada tipo de token de un solo uso. */
const VIGENCIA: Record<TipoToken, number> = {
  VERIFICACION_EMAIL: 2 * DIA,
  RECUPERACION_PASSWORD: HORA,
  INVITACION: 7 * DIA,
};

@Injectable()
export class TokensService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService<Entorno, true>,
  ) {}

  /**
   * Los tokens de un solo uso tienen 256 bits de entropia, asi que basta
   * SHA-256 para guardarlos: no hay nada que adivinar por fuerza bruta.
   * Las contrasenas, en cambio, van con argon2id.
   */
  private hashear(valor: string): string {
    return createHash('sha256').update(valor).digest('hex');
  }

  private generar(): string {
    return randomBytes(32).toString('base64url');
  }

  firmarAcceso(usuario: Pick<Usuario, 'id' | 'email' | 'rol'>): string {
    const carga: CargaUtilToken = {
      sub: usuario.id,
      email: usuario.email,
      rol: usuario.rol,
    };

    return this.jwt.sign(carga, {
      secret: this.config.get('JWT_ACCESS_SECRET', { infer: true }),
      expiresIn: this.config.get('JWT_ACCESS_TTL', { infer: true }),
    });
  }

  /** Crea una sesion de refresco y devuelve el token en claro (solo aqui existe). */
  async crearSesionRefresco(
    usuarioId: string,
    contexto: { ip?: string | null; agenteUsuario?: string | null },
  ): Promise<{ token: string; expiraEn: Date }> {
    const token = this.generar();
    const dias = this.config.get('JWT_REFRESH_TTL_DIAS', { infer: true });
    const expiraEn = new Date(Date.now() + dias * DIA);

    await this.prisma.sesionRefresco.create({
      data: {
        usuarioId,
        tokenHash: this.hashear(token),
        expiraEn,
        ip: contexto.ip ?? null,
        agenteUsuario: contexto.agenteUsuario?.slice(0, 250) ?? null,
      },
    });

    return { token, expiraEn };
  }

  /** Valida un token de refresco vigente y devuelve su sesion. */
  async buscarSesionVigente(token: string) {
    return this.prisma.sesionRefresco.findFirst({
      where: {
        tokenHash: this.hashear(token),
        revocadoEn: null,
        expiraEn: { gt: new Date() },
      },
      include: { usuario: true },
    });
  }

  async revocarSesion(token: string): Promise<void> {
    await this.prisma.sesionRefresco.updateMany({
      where: { tokenHash: this.hashear(token), revocadoEn: null },
      data: { revocadoEn: new Date() },
    });
  }

  async revocarSesionesDe(usuarioId: string): Promise<void> {
    await this.prisma.sesionRefresco.updateMany({
      where: { usuarioId, revocadoEn: null },
      data: { revocadoEn: new Date() },
    });
  }

  /** Crea un token de un solo uso e invalida los anteriores del mismo tipo. */
  async crearTokenUsuario(usuarioId: string, tipo: TipoToken): Promise<string> {
    const token = this.generar();

    await this.prisma.$transaction([
      this.prisma.tokenUsuario.updateMany({
        where: { usuarioId, tipo, usadoEn: null },
        data: { usadoEn: new Date() },
      }),
      this.prisma.tokenUsuario.create({
        data: {
          usuarioId,
          tipo,
          tokenHash: this.hashear(token),
          expiraEn: new Date(Date.now() + VIGENCIA[tipo]),
        },
      }),
    ]);

    return token;
  }

  /** Consume un token de un solo uso. Devuelve el usuario o null si no sirve. */
  async consumirTokenUsuario(token: string, tipo: TipoToken) {
    const registro = await this.prisma.tokenUsuario.findFirst({
      where: {
        tokenHash: this.hashear(token),
        tipo,
        usadoEn: null,
        expiraEn: { gt: new Date() },
      },
      include: { usuario: true },
    });

    if (!registro) return null;

    await this.prisma.tokenUsuario.update({
      where: { id: registro.id },
      data: { usadoEn: new Date() },
    });

    return registro.usuario;
  }

  /** Opciones comunes de cookie. */
  opcionesCookie(maxAge: number, path = '/') {
    return {
      httpOnly: true,
      sameSite: 'lax' as const,
      secure: this.config.get('COOKIE_SEGURA', { infer: true }),
      path,
      maxAge,
    };
  }

  milisegundosAcceso(): number {
    return 15 * 60 * 1000;
  }

  milisegundosRefresco(): number {
    return this.config.get('JWT_REFRESH_TTL_DIAS', { infer: true }) * DIA;
  }
}
