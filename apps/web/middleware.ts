import { NextResponse, type NextRequest } from 'next/server';
import { COOKIE_ACCESO, COOKIE_REFRESCO } from './lib/nombres-cookies';

/**
 * Puerta de entrada a las zonas con sesion.
 *
 * Solo mira si hay cookie de sesion: el middleware corre en el borde, sin
 * acceso a la base ni al secreto de los tokens, asi que no puede decidir si
 * alguien tiene permiso. Eso lo hace cada pagina con `exigirPanel`, contra la
 * API. Lo que se gana aqui es no renderizar una pagina entera para terminar
 * redirigiendo a quien nunca estuvo autenticado.
 *
 * Es deliberado que no verifique el rol: una cookie valida de aspirante pasa
 * este filtro y la rechaza el servidor en `/admin`, que es donde se puede
 * comprobar de verdad.
 */
export function middleware(peticion: NextRequest) {
  const tieneSesion = peticion.cookies.has(COOKIE_ACCESO) || peticion.cookies.has(COOKIE_REFRESCO);

  if (tieneSesion) return NextResponse.next();

  const destino = new URL('/ingreso', peticion.url);
  // Para devolver a la persona a donde iba despues de entrar.
  destino.searchParams.set('siguiente', peticion.nextUrl.pathname);

  return NextResponse.redirect(destino);
}

export const config = {
  matcher: ['/admin/:path*', '/portal/:path*', '/aspirante/:path*'],
};
