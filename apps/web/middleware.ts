import { NextResponse, type NextRequest } from 'next/server';
import { CABECERAS_FIJAS, politicaDeContenido } from './lib/cabeceras';
import { COOKIE_ACCESO, COOKIE_REFRESCO } from './lib/nombres-cookies';

/**
 * Dos trabajos en una sola pasada: la politica de contenido de cada respuesta
 * y la puerta de las zonas con sesion.
 *
 * **La politica de contenido.** Lleva un `nonce` nuevo en cada peticion, asi
 * que no puede ser una cabecera fija de la configuracion: hay que armarla aqui.
 * Se escribe en la peticion y en la respuesta, porque Next lee la cabecera de
 * la peticion para ponerle el nonce a sus propios scripts.
 *
 * **La puerta.** Solo mira si hay cookie de sesion: el middleware corre en el
 * borde, sin acceso a la base ni al secreto de los tokens, asi que no puede
 * decidir si alguien tiene permiso. Eso lo hace cada pagina con `exigirPanel`,
 * contra la API. Lo que se gana aqui es no renderizar una pagina entera para
 * terminar redirigiendo a quien nunca estuvo autenticado.
 *
 * Es deliberado que no verifique el rol: una cookie valida de aspirante pasa
 * este filtro y la rechaza el servidor en `/admin`, que es donde se puede
 * comprobar de verdad.
 */

/** Zonas que exigen cookie de sesion para siquiera renderizar. */
const ZONAS_CON_SESION = ['/admin', '/portal', '/aspirante'];

/** 128 bits en base64: suficiente para que nadie adivine el nonce de la pagina. */
function nonceNuevo(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes));
}

export function middleware(peticion: NextRequest) {
  const nonce = nonceNuevo();
  const politica = politicaDeContenido(nonce, process.env.NODE_ENV !== 'production');

  const ruta = peticion.nextUrl.pathname;
  const exigeSesion = ZONAS_CON_SESION.some((zona) => ruta === zona || ruta.startsWith(`${zona}/`));
  const tieneSesion = peticion.cookies.has(COOKIE_ACCESO) || peticion.cookies.has(COOKIE_REFRESCO);

  const respuesta = aplicar(() => {
    if (!exigeSesion || tieneSesion) {
      const cabeceras = new Headers(peticion.headers);
      cabeceras.set('x-nonce', nonce);
      cabeceras.set('Content-Security-Policy', politica);
      return NextResponse.next({ request: { headers: cabeceras } });
    }

    const destino = new URL('/ingreso', peticion.url);
    // Para devolver a la persona a donde iba despues de entrar.
    destino.searchParams.set('siguiente', ruta);
    return NextResponse.redirect(destino);
  }, politica);

  return respuesta;
}

/** Pone la politica y las cabeceras fijas en la respuesta, sea cual sea. */
function aplicar(crear: () => NextResponse, politica: string): NextResponse {
  const respuesta = crear();
  respuesta.headers.set('Content-Security-Policy', politica);
  for (const { key, value } of CABECERAS_FIJAS) respuesta.headers.set(key, value);
  return respuesta;
}

export const config = {
  /*
    Todo menos lo que no es una pagina. Las cabeceras importan en el documento
    HTML, que es donde corre el JavaScript; los archivos de `_next/static` y
    las imagenes de `public` las cubre `next.config.ts`, que si alcanza a los
    estaticos. Dejarlos fuera de aqui tambien evita gastar una invocacion del
    middleware por cada foto de una galeria.
  */
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|placeholders/|medios/).*)',
  ],
};
