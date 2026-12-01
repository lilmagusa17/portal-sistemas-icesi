/**
 * Cabeceras de seguridad del sitio.
 *
 * Viven aqui y no en `next.config.ts` porque la politica de contenido lleva un
 * `nonce` distinto en cada peticion, y eso solo se puede armar al atender la
 * peticion. Las que no cambian —HSTS, tipo de contenido, referente, permisos—
 * si estan en la configuracion, que ademas las aplica a los archivos estaticos,
 * donde el middleware no corre.
 */

/** De donde puede venir una imagen: lo nuestro, Cloudinary y los `data:` de los SVG. */
const IMAGENES = ["'self'", 'data:', 'https://res.cloudinary.com'];

/**
 * Politica de contenido con `nonce`.
 *
 * `strict-dynamic` es lo que hace que esto sirva de algo: en vez de mantener
 * una lista de dominios de confianza —que se queda corta el dia que alguien
 * agrega un script— confia en los scripts que llevan el nonce de esta peticion
 * y en los que esos scripts carguen. Next pone el nonce en los suyos leyendo
 * esta misma cabecera.
 *
 * `'unsafe-inline'` en los estilos es a proposito: next/font y Next inyectan
 * estilos en linea y no les ponen nonce. Un estilo en linea no ejecuta codigo,
 * asi que el riesgo no se parece al de un script, y la alternativa seria
 * quedarse sin tipografia.
 *
 * En desarrollo hacen falta dos permisos mas: `'unsafe-eval'`, que Turbopack
 * usa para recargar en caliente, y `ws:`, que es por donde avisa del cambio.
 * En produccion no entran.
 */
export function politicaDeContenido(nonce: string, desarrollo: boolean): string {
  const directivas: Record<string, string[]> = {
    'default-src': ["'self'"],
    'script-src': [
      "'self'",
      `'nonce-${nonce}'`,
      "'strict-dynamic'",
      ...(desarrollo ? ["'unsafe-eval'"] : []),
    ],
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': IMAGENES,
    'media-src': ["'self'", 'https://res.cloudinary.com'],
    'font-src': ["'self'"],
    // La subida de medios va del navegador a Cloudinary sin pasar por la API.
    'connect-src': [
      "'self'",
      'https://api.cloudinary.com',
      ...(desarrollo ? ['ws:', 'http://localhost:*'] : []),
    ],
    'frame-src': ["'none'"],
    'object-src': ["'none'"],
    // Que nadie meta el sitio en un iframe: con una sesion abierta, un iframe
    // invisible encima de un boton es la forma clasica de hacer clic por otro.
    'frame-ancestors': ["'none'"],
    'base-uri': ["'self'"],
    // Los formularios solo pueden enviar a este mismo origen.
    'form-action': ["'self'"],
  };

  const politica = Object.entries(directivas)
    .map(([directiva, valores]) => `${directiva} ${valores.join(' ')}`)
    .join('; ');

  // En produccion, cualquier recurso que quedara escrito con http se pide por
  // https en vez de fallar o viajar en claro.
  return desarrollo ? politica : `${politica}; upgrade-insecure-requests`;
}

/**
 * Cabeceras fijas, las mismas en cada respuesta.
 *
 * HSTS se manda siempre: sobre http el navegador la ignora, asi que no estorba
 * en local y no hay que acordarse de encenderla al desplegar.
 */
export const CABECERAS_FIJAS = [
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // El sitio no usa camara, microfono ni ubicacion. Decirlo cierra la puerta
  // a que un script de terceros las pida en nombre del sitio.
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=()',
  },
  // Lo mismo que `frame-ancestors`, para navegadores que no leen CSP 3.
  { key: 'X-Frame-Options', value: 'DENY' },
] as const;
