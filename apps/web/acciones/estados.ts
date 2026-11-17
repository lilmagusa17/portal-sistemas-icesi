/**
 * Estados iniciales de los formularios.
 *
 * Viven aparte de las acciones porque un archivo con `'use server'` solo puede
 * exportar funciones asincronas: cualquier constante o tipo exportado desde
 * ahi rompe la compilacion.
 */

export type EstadoFormulario = {
  errores: string[];
  /** Valores escritos, para no vaciar el formulario cuando algo falla. */
  valores?: Record<string, string>;
};

export const ESTADO_INICIAL: EstadoFormulario = { errores: [] };

export type EstadoInscripcion = {
  errores: string[];
};

export const ESTADO_INICIAL_INSCRIPCION: EstadoInscripcion = { errores: [] };

export type EstadoRegistro = {
  errores: string[];
  /** Mensaje de exito. Nulo mientras no se haya registrado nada. */
  listo: string | null;
  valores?: Record<string, string>;
};

export const ESTADO_INICIAL_REGISTRO: EstadoRegistro = { errores: [], listo: null };
