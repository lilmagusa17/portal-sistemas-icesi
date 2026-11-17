import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { EstadoUsuario } from '@prisma/client';
import type { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { CargaUtilToken, UsuarioAutenticado } from '../comun/tipos/usuario-autenticado';
import type { Entorno } from '../config/env.validation';
import { PrismaService } from '../prisma/prisma.service';
import { COOKIE_ACCESO } from './tokens.service';

/** Lee el token de la cookie httpOnly; acepta Bearer solo para pruebas con Swagger. */
function extraerToken(peticion: Request): string | null {
  const cookies = peticion.cookies as Record<string, string> | undefined;
  const deCookie = cookies?.[COOKIE_ACCESO];
  if (deCookie) return deCookie;
  return ExtractJwt.fromAuthHeaderAsBearerToken()(peticion);
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    config: ConfigService<Entorno, true>,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: extraerToken,
      ignoreExpiration: false,
      secretOrKey: config.get('JWT_ACCESS_SECRET', { infer: true }),
    });
  }

  /**
   * Se consulta el usuario en cada peticion a proposito: asi un cambio de rol
   * o una suspension surten efecto sin esperar a que venza el token.
   */
  async validate(carga: CargaUtilToken): Promise<UsuarioAutenticado> {
    const usuario = await this.prisma.usuario.findUnique({
      where: { id: carga.sub },
      select: { id: true, email: true, rol: true, nombre: true, estado: true },
    });

    if (!usuario || usuario.estado === EstadoUsuario.SUSPENDIDO) {
      throw new UnauthorizedException('Sesión no válida');
    }

    return {
      id: usuario.id,
      email: usuario.email,
      rol: usuario.rol,
      nombre: usuario.nombre,
    };
  }
}
