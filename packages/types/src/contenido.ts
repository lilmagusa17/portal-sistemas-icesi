import { z } from 'zod';

export const ESTADOS_CONTENIDO = ['BORRADOR', 'PUBLICADO', 'ARCHIVADO'] as const;
export const VISIBILIDADES = ['PUBLICA', 'INTERNA'] as const;
export const MODALIDADES = ['PRESENCIAL', 'VIRTUAL', 'HIBRIDA'] as const;
export const TIPOS_MEDIO = ['IMAGEN', 'VIDEO'] as const;

export const esquemaEstadoContenido = z.enum(ESTADOS_CONTENIDO);
export const esquemaVisibilidad = z.enum(VISIBILIDADES);
export const esquemaModalidad = z.enum(MODALIDADES);
export const esquemaTipoMedio = z.enum(TIPOS_MEDIO);

export type EstadoContenido = z.infer<typeof esquemaEstadoContenido>;
export type Visibilidad = z.infer<typeof esquemaVisibilidad>;
export type Modalidad = z.infer<typeof esquemaModalidad>;
export type TipoMedio = z.infer<typeof esquemaTipoMedio>;

/** Respuesta de /health, compartida entre API y web. */
export const esquemaSalud = z.object({
  estado: z.string(),
  baseDeDatos: z.string(),
  version: z.string(),
  marcaDeTiempo: z.string(),
});

export type Salud = z.infer<typeof esquemaSalud>;
