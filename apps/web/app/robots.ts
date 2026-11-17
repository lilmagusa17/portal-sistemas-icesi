import type { MetadataRoute } from 'next';

const SITIO = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

/**
 * Reglas para buscadores.
 *
 * `/design-system` es una pagina interna de referencia y el panel y los
 * portales trabajan con sesion: nada de eso tiene por que indexarse.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/design-system', '/admin', '/portal', '/aspirante'],
      },
    ],
    sitemap: `${SITIO}/sitemap.xml`,
  };
}
