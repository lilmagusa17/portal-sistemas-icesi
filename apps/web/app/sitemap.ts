import type { MetadataRoute } from 'next';
import { galerias, novedadesPublicadas, proximosEventos } from '../lib/contenido';

const SITIO = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

/**
 * Mapa del sitio.
 *
 * Incluye las secciones fijas y el contenido publicado que trae la API. Si la
 * API no responde, los listados vuelven vacios y el mapa queda con las
 * secciones fijas: preferible a no publicar mapa.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [novedades, eventos, albumes] = await Promise.all([
    novedadesPublicadas(100),
    proximosEventos(100),
    galerias(100),
  ]);

  const fijas: MetadataRoute.Sitemap = [
    { url: SITIO, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITIO}/programa`, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${SITIO}/novedades`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITIO}/eventos`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITIO}/galeria`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITIO}/graduados`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITIO}/contacto`, changeFrequency: 'yearly', priority: 0.5 },
  ];

  return [
    ...fijas,
    ...novedades.datos.map((novedad) => ({
      url: `${SITIO}/novedades/${novedad.slug}`,
      lastModified: novedad.actualizadoEn,
      changeFrequency: 'yearly' as const,
      priority: 0.7,
    })),
    ...eventos.datos.map((evento) => ({
      url: `${SITIO}/eventos/${evento.slug}`,
      lastModified: evento.inicioEn,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
    ...albumes.datos.map((album) => ({
      url: `${SITIO}/galeria/${album.slug}`,
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    })),
  ];
}
