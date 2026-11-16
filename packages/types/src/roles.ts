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
