import type {
  Evento,
  Novedad,
  Perfil,
  RecursoEstudiante,
  RegistroEventoPropio,
  RespuestaPaginada,
} from '@plataforma/types';
import { inicioSegunRol, puedeVerInternas } from '@plataforma/types';
import type { Route } from 'next';
import { redirect } from 'next/navigation';
import { ajustes, proximosEventos } from './contenido';
import { llamarApi, sesionActual } from './sesion';

/**
 * Lecturas y guardia del portal del estudiante.
 *
 * Mismo reparto que en el panel: el middleware solo comprueba que haya cookie y
 * aqui se decide quien entra, contra el perfil que devuelve la API. Lo que
 * cambia es la pregunta: en el panel es "puede administrar", aqui es "ya estudia
 * aqui", que es lo que separa un estudiante de un aspirante.
 *
 * Nada de esto se cachea. Las novedades internas dependen de quien pregunta, y
 * un listado cacheado por ruta las serviria a cualquiera.
 */

/** Exige sesion de alguien que ya pertenece al programa. */
export async function exigirPortal(): Promise<Perfil> {
  const perfil = await sesionActual();

  // Sin sesion el middleware ya habria redirigido; esto cubre la cookie que
  // vence entre la peticion y el render.
  if (!perfil) redirect('/ingreso?siguiente=/portal');

  // Un aspirante tiene sesion valida y pasa el middleware, pero su sitio es el
  // portal de admisiones: alla ve el estado de su inscripcion, que es lo que le
  // sirve. Administradores y editores si entran: son personal del programa y
  // las novedades internas tambien son para ellos.
  if (!puedeVerInternas(perfil.rol)) redirect(inicioSegunRol(perfil.rol) as Route);

  return perfil;
}

function listadoVacio<T>(limite: number): RespuestaPaginada<T> {
  return { datos: [], meta: { total: 0, pagina: 1, limite, paginas: 1 } };
}

/**
 * Novedades visibles para quien tiene sesion: publicas e internas.
 *
 * Devuelve vacio si la API falla, como el resto del sitio: el portal muestra
 * varias secciones en una pantalla y que una no cargue no justifica tumbarla.
 */
export async function novedadesDelPortal(
  pagina = 1,
  limite = 10,
): Promise<RespuestaPaginada<Novedad>> {
  const respuesta = await llamarApi<RespuestaPaginada<Novedad>>(
    `/novedades/mias?pagina=${pagina}&limite=${limite}`,
  );
  return respuesta.ok
    ? (respuesta.datos ?? listadoVacio<Novedad>(limite))
    : listadoVacio<Novedad>(limite);
}

/** Detalle de una novedad, interna incluida. `null` si no existe. */
export async function novedadDelPortal(slug: string): Promise<Novedad | null> {
  const respuesta = await llamarApi<Novedad>(`/novedades/mias/${slug}`);
  return respuesta.ok ? respuesta.datos : null;
}

/**
 * Agenda del programa: los eventos publicados que vienen.
 *
 * Reusa la lectura cacheada del sitio publico, con su etiqueta `eventos`: la
 * agenda es la misma para todo el mundo, asi que no hay razon para pedirla otra
 * vez por persona. Lo que publica el panel se ve aqui igual de rapido, porque
 * invalida esa etiqueta.
 */
export async function agendaDelPrograma(limite = 20): Promise<Evento[]> {
  const listado = await proximosEventos(limite);
  return listado.datos;
}

/** Eventos a los que esta persona ya se registro. */
export async function misRegistros(): Promise<RegistroEventoPropio[]> {
  const respuesta = await llamarApi<RegistroEventoPropio[]>('/eventos/mis-registros');
  return respuesta.ok ? (respuesta.datos ?? []) : [];
}

/**
 * Enlaces a recursos, desde los ajustes del sitio.
 *
 * Se descartan los que no tengan titulo y direccion: la lista la escribe una
 * persona en el panel y media fila guardada no deberia pintar un enlace roto.
 */
export async function recursosDelEstudiante(): Promise<RecursoEstudiante[]> {
  const configuracion = await ajustes();
  const recursos = configuracion.recursos;
  if (!Array.isArray(recursos)) return [];

  return recursos.filter(
    (recurso) =>
      typeof recurso?.titulo === 'string' &&
      recurso.titulo.trim() !== '' &&
      typeof recurso?.url === 'string' &&
      recurso.url.trim() !== '',
  );
}
