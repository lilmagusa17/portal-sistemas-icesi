import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Rol } from '@prisma/client';
import { RolesGuard } from './roles.guard';
import type { UsuarioAutenticado } from '../tipos/usuario-autenticado';

/**
 * Contexto de ejecucion de mentira, con lo poco que el guardia mira: el
 * usuario que dejo la sesion en la peticion.
 */
function contextoCon(usuario?: Partial<UsuarioAutenticado>): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => ({ user: usuario }) }),
    getHandler: () => () => undefined,
    getClass: () => class {},
  } as unknown as ExecutionContext;
}

function guardiaQuePermite(roles: Rol[] | undefined): RolesGuard {
  const reflector = new Reflector();
  jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(roles);
  return new RolesGuard(reflector);
}

describe('RolesGuard', () => {
  it('deja pasar cuando el endpoint no declara roles', () => {
    expect(guardiaQuePermite(undefined).canActivate(contextoCon())).toBe(true);
  });

  it('deja pasar cuando el rol esta en la lista', () => {
    const guardia = guardiaQuePermite([Rol.ADMIN, Rol.EDITOR]);
    expect(guardia.canActivate(contextoCon({ rol: Rol.EDITOR }))).toBe(true);
  });

  it('rechaza un rol que no esta en la lista', () => {
    const guardia = guardiaQuePermite([Rol.ADMIN]);
    expect(() => guardia.canActivate(contextoCon({ rol: Rol.EDITOR }))).toThrow(ForbiddenException);
  });

  // Un endpoint con roles declarados nunca puede quedar abierto por accidente:
  // sin usuario resuelto no hay rol que comparar, y eso es un no.
  it('rechaza cuando no hay usuario en la peticion', () => {
    const guardia = guardiaQuePermite([Rol.ADMIN]);
    expect(() => guardia.canActivate(contextoCon())).toThrow(ForbiddenException);
  });

  it('trata una lista vacia como "sin restriccion"', () => {
    expect(guardiaQuePermite([]).canActivate(contextoCon())).toBe(true);
  });
});
