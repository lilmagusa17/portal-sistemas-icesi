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

/**
 * Estado de los formularios del panel.
 *
 * `listo` existe porque en el panel guardar no siempre navega: editar una
 * novedad deja a quien edita en la misma pantalla y hay que decirle que si se
 * guardo. Al crear, en cambio, la accion redirige y este estado no se usa.
 */
export type EstadoPanel = {
  errores: string[];
  listo: string | null;
};

export const ESTADO_INICIAL_PANEL: EstadoPanel = { errores: [], listo: null };
