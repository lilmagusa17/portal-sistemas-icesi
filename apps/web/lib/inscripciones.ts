import type { FormularioInscripcion, InscripcionPropia } from '@plataforma/types';
import { llamarApi } from './sesion';

/**
 * Lecturas de inscripcion.
 *
 * Nada de esto se cachea: el formulario puede cerrarse en cualquier momento y
 * las inscripciones son de quien pregunta.
 */

export async function formularioInscripcion(): Promise<FormularioInscripcion | null> {
  const respuesta = await llamarApi<FormularioInscripcion>('/inscripciones/formulario');
  return respuesta.ok ? respuesta.datos : null;
}

export async function misInscripciones(): Promise<InscripcionPropia[]> {
  const respuesta = await llamarApi<InscripcionPropia[]>('/inscripciones/mias');
  return respuesta.ok ? (respuesta.datos ?? []) : [];
}
