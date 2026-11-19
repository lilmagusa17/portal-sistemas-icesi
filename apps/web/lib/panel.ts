import type { Perfil, RespuestaPaginada } from '@plataforma/types';
import { inicioSegunRol, puedeAdministrar } from '@plataforma/types';
import type { Route } from 'next';
import { redirect } from 'next/navigation';
import { llamarApi, sesionActual } from './sesion';

/**
 * Lecturas y guardias del panel administrativo.
 *
 * El permiso se comprueba aqui, en el servidor, contra el perfil que devuelve
 * la API. El middleware solo mira si hay cookie; la decision de quien entra la
 * toma esta funcion, que es la unica que conoce el rol de verdad.
 *
 * Nada de lo que lee el panel se cachea: quien administra tiene que ver el
 * estado real, incluidos los borradores que acaba de guardar.
 */

/** Exige sesion con permiso de panel (administrador o editor). */
export async function exigirPanel(): Promise<Perfil> {
  const perfil = await sesionActual();

  // Sin sesion el middleware ya habria redirigido; esto cubre el caso de una
  // cookie vencida entre la peticion y el render.
  if (!perfil) redirect('/ingreso?siguiente=/admin');

  // Un aspirante o estudiante con sesion valida pasa el middleware: aqui se le
  // manda a su propio portal en vez de mostrarle un error.
  if (!puedeAdministrar(perfil.rol)) redirect(inicioSegunRol(perfil.rol) as Route);

  return perfil;
}

/** Exige rol de administrador. Editor no entra: no ve personas ni ajustes. */
export async function exigirAdmin(): Promise<Perfil> {
  const perfil = await exigirPanel();
  if (perfil.rol !== 'ADMIN') redirect('/admin');
  return perfil;
}

export type Parametros = Record<string, string | number | boolean | undefined>;

function conParametros(ruta: string, parametros: Parametros = {}): string {
  const partes = new URLSearchParams();
  for (const [clave, valor] of Object.entries(parametros)) {
    if (valor !== undefined && valor !== '') partes.set(clave, String(valor));
  }
  const cadena = partes.toString();
  return cadena ? `${ruta}?${cadena}` : ruta;
}

function listadoVacio<T>(limite: number): RespuestaPaginada<T> {
  return { datos: [], meta: { total: 0, pagina: 1, limite, paginas: 1 } };
}

/**
 * Listado paginado del panel.
 *
 * Devuelve vacio si la API falla, igual que el sitio publico: el panel tiene
 * varias secciones por pantalla y que una no cargue no justifica tumbar la
 * pagina. El error queda en el log del servidor.
 */
export async function listarPanel<T>(
  ruta: string,
  parametros: Parametros = {},
): Promise<RespuestaPaginada<T>> {
  const limite = Number(parametros['limite'] ?? 20);
  const respuesta = await llamarApi<RespuestaPaginada<T>>(conParametros(ruta, parametros));
  return respuesta.ok ? (respuesta.datos ?? listadoVacio<T>(limite)) : listadoVacio<T>(limite);
}

/** Detalle del panel. `null` cuando no existe o no se pudo leer. */
export async function obtenerPanel<T>(
  ruta: string,
  parametros: Parametros = {},
): Promise<T | null> {
  const respuesta = await llamarApi<T>(conParametros(ruta, parametros));
  return respuesta.ok ? respuesta.datos : null;
}

/** Lee el parametro de pagina del listado. */
export function numeroDePagina(valor: string | undefined): number {
  const numero = Number(valor);
  return Number.isFinite(numero) && numero >= 1 ? Math.floor(numero) : 1;
}
