import type { Rol } from '@prisma/client';

/** Lo que viaja dentro del token de acceso. */
export type CargaUtilToken = {
  sub: string;
  email: string;
  rol: Rol;
};

/** Usuario resuelto por la estrategia JWT y adjuntado a la peticion. */
export type UsuarioAutenticado = {
  id: string;
  email: string;
  rol: Rol;
  nombre: string;
};
