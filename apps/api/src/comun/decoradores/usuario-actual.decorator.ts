import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { UsuarioAutenticado } from '../tipos/usuario-autenticado';

/** Inyecta el usuario autenticado en el parametro del controlador. */
export const UsuarioActual = createParamDecorator(
  (_datos: unknown, contexto: ExecutionContext): UsuarioAutenticado => {
    const peticion = contexto.switchToHttp().getRequest<Request>();
    return peticion.user as UsuarioAutenticado;
  },
);
