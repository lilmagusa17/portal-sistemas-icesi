import type { Perfil } from '@plataforma/types';
import { cookies } from 'next/headers';
import { cache } from 'react';
import { COOKIE_ACCESO, COOKIE_REFRESCO } from './nombres-cookies';

/**
 * Sesion del lado del servidor.
 *
 * El navegador nunca habla con la API: llama a la web (server actions y Server
 * Components) y la web reenvia la peticion a la API con las cookies de sesion.
 * Asi las cookies siguen siendo `httpOnly` y en produccion la API puede vivir
 * en otro host sin pelear con terceros bloqueando cookies entre dominios.
 *
 * El precio es que la web tiene que copiar a mano las cookies en los dos
 * sentidos: hacia la API al llamar (`cabeceraCookie`) y hacia el navegador
 * cuando la API las renueva (`guardarCookies`).
 */

const BASE =
  process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1';

export { COOKIE_ACCESO, COOKIE_REFRESCO } from './nombres-cookies';

/**
 * La API marca la cookie de refresco con la ruta de su propio endpoint. En la
 * web se guarda en `/` porque quien la usa es el servidor de Next, no el
 * navegador, y de otra forma no volveria nunca.
 */
const RUTA_COOKIE = '/';

export type Respuesta<T> = {
  ok: boolean;
  estado: number;
  datos: T | null;
  /** Mensajes de error de la API, ya normalizados a una lista. */
  errores: string[];
};

type Peticion = {
  metodo?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  cuerpo?: unknown;
  /** Copia al navegador las cookies que devuelva la API (ingreso, registro). */
  propagarCookies?: boolean;
  /**
   * Uso interno: corta el reintento tras refrescar, para que un 401 del propio
   * `/auth/refrescar` no entre en bucle.
   */
  sinReintento?: boolean;
};

function mensajes(cuerpo: unknown): string[] {
  if (typeof cuerpo !== 'object' || cuerpo === null) return [];
  const mensaje = (cuerpo as { message?: unknown }).message;
  if (typeof mensaje === 'string') return [mensaje];
  if (Array.isArray(mensaje)) return mensaje.filter((m): m is string => typeof m === 'string');
  return [];
}

async function cabeceraCookie(): Promise<string | undefined> {
  const almacen = await cookies();
  const pares = [COOKIE_ACCESO, COOKIE_REFRESCO]
    .map((nombre) => {
      const valor = almacen.get(nombre)?.value;
      return valor ? `${nombre}=${valor}` : null;
    })
    .filter((par): par is string => par !== null);

  return pares.length > 0 ? pares.join('; ') : undefined;
}

/**
 * Pasa al navegador las cookies que emitio la API.
 *
 * Solo se puede escribir cookies dentro de una server action o un route
 * handler; en un Server Component Next lanza. De ahi el try/catch: una lectura
 * que de paso renueva el token no debe tumbar la pagina.
 */
async function guardarCookies(respuesta: Response): Promise<void> {
  const recibidas = respuesta.headers.getSetCookie?.() ?? [];
  if (recibidas.length === 0) return;

  let almacen: Awaited<ReturnType<typeof cookies>>;
  try {
    almacen = await cookies();
  } catch {
    return;
  }

  for (const cruda of recibidas) {
    const [asignacion, ...atributos] = cruda.split(';');
    if (!asignacion) continue;
    const separador = asignacion.indexOf('=');
    if (separador < 1) continue;

    const nombre = asignacion.slice(0, separador).trim();
    const valor = asignacion.slice(separador + 1).trim();
    if (nombre !== COOKIE_ACCESO && nombre !== COOKIE_REFRESCO) continue;

    const maxAge = atributos
      .map((atributo) => atributo.trim().toLowerCase())
      .find((atributo) => atributo.startsWith('max-age='));
    const segundos = maxAge ? Number(maxAge.slice('max-age='.length)) : undefined;

    try {
      almacen.set(nombre, valor, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: RUTA_COOKIE,
        ...(segundos !== undefined && Number.isFinite(segundos) ? { maxAge: segundos } : {}),
      });
    } catch {
      return;
    }
  }
}

/**
 * Arma la cabecera `Cookie` con lo que acaba de emitir la API.
 *
 * Hace falta para el reintento tras refrescar: en un Server Component no se
 * puede escribir en el almacen de cookies, asi que el token nuevo solo existe
 * en la respuesta del refresco y hay que leerlo de ahi.
 */
function cookieDeRespuesta(respuesta: Response): string | undefined {
  const pares: string[] = [];

  for (const cruda of respuesta.headers.getSetCookie?.() ?? []) {
    const [asignacion] = cruda.split(';');
    if (!asignacion) continue;
    const separador = asignacion.indexOf('=');
    if (separador < 1) continue;

    const nombre = asignacion.slice(0, separador).trim();
    const valor = asignacion.slice(separador + 1).trim();
    if (nombre === COOKIE_ACCESO || nombre === COOKIE_REFRESCO) {
      pares.push(`${nombre}=${valor}`);
    }
  }

  return pares.length > 0 ? pares.join('; ') : undefined;
}

const SIN_RED = 'No pudimos comunicarnos con el servidor. Intenta de nuevo en un momento.';

/** Una sola ida a la API, con la cabecera `Cookie` que se le pase. */
async function pedir(
  ruta: string,
  peticion: Peticion,
  cookie: string | undefined,
): Promise<Response | null> {
  try {
    return await fetch(`${BASE}${ruta}`, {
      method: peticion.metodo ?? 'GET',
      headers: {
        Accept: 'application/json',
        ...(peticion.cuerpo !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(cookie ? { Cookie: cookie } : {}),
      },
      ...(peticion.cuerpo !== undefined ? { body: JSON.stringify(peticion.cuerpo) } : {}),
      // Nada de esto se puede cachear: depende de quien pregunta.
      cache: 'no-store',
    });
  } catch (error) {
    console.error(`API inalcanzable en ${ruta}:`, error instanceof Error ? error.message : error);
    return null;
  }
}

async function leer<T>(respuesta: Response): Promise<Respuesta<T>> {
  const texto = await respuesta.text();
  const cuerpo: unknown = texto ? JSON.parse(texto) : null;

  return {
    ok: respuesta.ok,
    estado: respuesta.status,
    datos: respuesta.ok ? (cuerpo as T) : null,
    errores: respuesta.ok ? [] : mensajes(cuerpo),
  };
}

/**
 * Llama a la API con la sesion de quien navega. Nunca lanza por un 4xx.
 *
 * Si la API responde 401 y hay cookie de refresco, rota la sesion y repite la
 * peticion una vez. Sin eso, una pantalla abierta mas de quince minutos —lo que
 * vive el token de acceso— respondia "Unauthorized" al guardar aunque la sesion
 * siguiera viva: solo `sesionActual` refrescaba, y las acciones del panel y del
 * portal llaman aqui directo.
 */
export async function llamarApi<T>(ruta: string, peticion: Peticion = {}): Promise<Respuesta<T>> {
  const cookie = await cabeceraCookie();

  const respuesta = await pedir(ruta, peticion, cookie);
  if (!respuesta) return { ok: false, estado: 0, datos: null, errores: [SIN_RED] };

  if (peticion.propagarCookies) await guardarCookies(respuesta);

  const puedeRefrescar =
    respuesta.status === 401 && !peticion.sinReintento && cookie?.includes(`${COOKIE_REFRESCO}=`);

  if (!puedeRefrescar) return leer<T>(respuesta);

  const renovada = await pedir('/auth/refrescar', { metodo: 'POST', sinReintento: true }, cookie);
  if (!renovada?.ok) return leer<T>(respuesta);

  await guardarCookies(renovada);

  // El reintento usa las cookies de la respuesta del refresco y no el almacen:
  // en un Server Component no se puede escribir en el almacen y el token nuevo
  // se perderia.
  const frescas = cookieDeRespuesta(renovada) ?? cookie;
  const segunda = await pedir(ruta, peticion, frescas);
  if (!segunda) return { ok: false, estado: 0, datos: null, errores: [SIN_RED] };

  if (peticion.propagarCookies) await guardarCookies(segunda);

  return leer<T>(segunda);
}

/**
 * Perfil de quien navega, o `null` si no hay sesion.
 *
 * `cache` lo resuelve una sola vez por peticion: la cabecera, el portal y la
 * pagina pueden preguntar sin multiplicar llamadas a la API.
 *
 * No refresca por su cuenta: eso lo hace `llamarApi` para cualquier ruta. Si lo
 * intentara tambien aqui, el refresco rotaria el token dos veces y el segundo
 * intento viajaria con uno ya invalidado.
 */
export const sesionActual = cache(async (): Promise<Perfil | null> => {
  const almacen = await cookies();
  // Sin cookie no vale la pena el viaje: la respuesta seria 401 segura.
  if (!almacen.get(COOKIE_ACCESO) && !almacen.get(COOKIE_REFRESCO)) return null;

  const respuesta = await llamarApi<Perfil>('/auth/yo');
  return respuesta.ok ? respuesta.datos : null;
});

/** Borra las cookies de sesion del navegador. Solo en server actions. */
export async function olvidarSesion(): Promise<void> {
  const almacen = await cookies();
  almacen.delete(COOKIE_ACCESO);
  almacen.delete(COOKIE_REFRESCO);
}
