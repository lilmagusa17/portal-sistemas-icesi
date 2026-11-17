import type { RespuestaPaginada } from '@plataforma/types';

/**
 * Cliente de lectura de la API publica.
 *
 * Solo lo usan Server Components: la URL interna (`API_URL`) nunca llega al
 * navegador. Las mutaciones del panel iran por rutas propias, no por aqui.
 *
 * Criterio de errores, que no es el mismo para listados y detalles:
 *
 * - Un **detalle** distingue "no existe" (404 de la API, que la pagina
 *   convierte en `notFound()`) de "no se pudo leer" (API caida o con error,
 *   que lanza). Si no se distinguiera, una caida de la API devolveria 404 en
 *   paginas que si existen y los buscadores las sacarian del indice.
 * - Un **listado** nunca lanza: devuelve vacio y la seccion se dibuja con su
 *   estado vacio. Que la agenda no cargue no justifica tumbar la pagina
 *   entera.
 */

const BASE =
  process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1';

/** Segundos que Next sirve la respuesta cacheada antes de volver a pedirla. */
const REVALIDAR_POR_DEFECTO = 60;

export type OpcionesConsulta = {
  /** Etiqueta de cache para invalidar desde el panel cuando se publique algo. */
  etiqueta?: string;
  revalidar?: number;
  parametros?: Record<string, string | number | boolean | undefined>;
};

/** Fallo de infraestructura: la API no respondio o respondio con error. */
export class ErrorDeApi extends Error {
  constructor(
    readonly ruta: string,
    readonly estado?: number,
    causa?: unknown,
  ) {
    super(`La API falló en ${ruta}${estado ? ` (${estado})` : ''}`);
    this.name = 'ErrorDeApi';
    this.cause = causa;
  }
}

function construirUrl(ruta: string, parametros: OpcionesConsulta['parametros']): string {
  const url = new URL(`${BASE}${ruta}`);
  for (const [clave, valor] of Object.entries(parametros ?? {})) {
    if (valor !== undefined) url.searchParams.set(clave, String(valor));
  }
  return url.toString();
}

/** Devuelve el recurso, `null` si la API responde 404, y lanza si falla. */
async function pedir<T>(ruta: string, opciones: OpcionesConsulta = {}): Promise<T | null> {
  const url = construirUrl(ruta, opciones.parametros);

  let respuesta: Response;
  try {
    respuesta = await fetch(url, {
      headers: { Accept: 'application/json' },
      next: {
        revalidate: opciones.revalidar ?? REVALIDAR_POR_DEFECTO,
        ...(opciones.etiqueta ? { tags: [opciones.etiqueta] } : {}),
      },
    });
  } catch (error) {
    // Tipicamente la API apagada, o un problema de red entre web y API.
    console.error(`API inalcanzable en ${ruta}:`, error instanceof Error ? error.message : error);
    throw new ErrorDeApi(ruta, undefined, error);
  }

  if (respuesta.status === 404) return null;

  if (!respuesta.ok) {
    console.error(`API ${respuesta.status} en ${ruta}`);
    throw new ErrorDeApi(ruta, respuesta.status);
  }

  return (await respuesta.json()) as T;
}

/**
 * Detalle de un recurso. `null` significa que no existe; si la API falla,
 * lanza y la pagina termina en la pantalla de error, no en un 404 falso.
 */
export function obtener<T>(ruta: string, opciones?: OpcionesConsulta): Promise<T | null> {
  return pedir<T>(ruta, opciones);
}

function listadoVacio<T>(limite: number): RespuestaPaginada<T> {
  return { datos: [], meta: { total: 0, pagina: 1, limite, paginas: 1 } };
}

/** Listado paginado. Ante cualquier fallo devuelve un listado vacio. */
export async function listar<T>(
  ruta: string,
  opciones: OpcionesConsulta = {},
): Promise<RespuestaPaginada<T>> {
  const limite = Number(opciones.parametros?.limite ?? 20);

  try {
    const respuesta = await pedir<RespuestaPaginada<T>>(ruta, opciones);
    return respuesta ?? listadoVacio<T>(limite);
  } catch {
    // Ya quedo registrado en `pedir`; aqui solo se degrada la seccion.
    return listadoVacio<T>(limite);
  }
}
