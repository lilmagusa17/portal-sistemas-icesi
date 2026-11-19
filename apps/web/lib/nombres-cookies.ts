/**
 * Nombres de las cookies de sesion.
 *
 * Viven en su propio archivo porque los necesita el middleware, que corre en
 * el borde y no puede importar `lib/sesion.ts`: ese modulo usa `next/headers`
 * y el cliente de la API, que ahi no existen.
 */

export const COOKIE_ACCESO = 'acceso';
export const COOKIE_REFRESCO = 'refresco';
