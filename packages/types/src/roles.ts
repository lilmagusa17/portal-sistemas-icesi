import { z } from 'zod';

/** Roles de la plataforma. Debe coincidir con el enum Rol de Prisma. */
export const ROLES = ['ADMIN', 'EDITOR', 'ESTUDIANTE', 'ASPIRANTE'] as const;

export const esquemaRol = z.enum(ROLES);
export type Rol = z.infer<typeof esquemaRol>;

/** Rutas protegidas por rol, usadas por el middleware de Next. */
export const RUTAS_POR_ROL: Record<Rol, readonly string[]> = {
  ADMIN: ['/admin'],
  EDITOR: ['/admin'],
  ESTUDIANTE: ['/portal'],
  ASPIRANTE: ['/aspirante'],
};

export function puedeAdministrar(rol: Rol): boolean {
  return rol === 'ADMIN' || rol === 'EDITOR';
}

/**
 * Dónde empieza cada rol al ingresar.
 *
 * Sale de `RUTAS_POR_ROL` para que no haya dos listas que mantener: si mañana
 * un rol gana una zona propia, el destino cambia con ella.
 */
export function inicioSegunRol(rol: Rol): string {
  return RUTAS_POR_ROL[rol][0] ?? '/aspirante';
}

/** Quién ve las novedades internas: todos menos quien aún no estudia aquí. */
export function puedeVerInternas(rol: Rol): boolean {
  return rol !== 'ASPIRANTE';
}
