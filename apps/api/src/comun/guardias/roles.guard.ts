import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Rol } from '@prisma/client';
import type { Request } from 'express';
import { CLAVE_ROLES } from '../decoradores/roles.decorator';
import type { UsuarioAutenticado } from '../tipos/usuario-autenticado';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(contexto: ExecutionContext): boolean {
    const permitidos = this.reflector.getAllAndOverride<Rol[] | undefined>(CLAVE_ROLES, [
      contexto.getHandler(),
      contexto.getClass(),
    ]);

    if (!permitidos || permitidos.length === 0) return true;

    const peticion = contexto.switchToHttp().getRequest<Request>();
    const usuario = peticion.user as UsuarioAutenticado | undefined;

    if (!usuario || !permitidos.includes(usuario.rol)) {
      throw new ForbiddenException('No tienes permisos para esta accion');
    }

    return true;
  }
}
