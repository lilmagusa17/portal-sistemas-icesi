import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  Contenedor,
  IconoFlechaDerecha,
  IconoUsuario,
  Seccion,
  variantesBoton,
} from '@plataforma/ui';
import { BloquesContenido } from '../../../../componentes/bloques-contenido';
import { MedioImagen } from '../../../../componentes/medio-imagen';
import { TarjetaNovedad } from '../../../../componentes/tarjeta-novedad';
import { novedadPorSlug, novedadesPublicadas } from '../../../../lib/contenido';
import { fechaLarga } from '../../../../lib/formato';

type Parametros = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Parametros): Promise<Metadata> {
  const { slug } = await params;
  const novedad = await novedadPorSlug(slug);
  if (!novedad) return { title: 'Novedad no encontrada' };

  return {
    title: novedad.titulo,
    description: novedad.resumen,
    openGraph: {
      title: novedad.titulo,
      description: novedad.resumen,
      type: 'article',
      ...(novedad.publicadoEn ? { publishedTime: novedad.publicadoEn } : {}),
      ...(novedad.portada
        ? { images: [{ url: novedad.portada.url, alt: novedad.portada.alt }] }
        : {}),
    },
  };
}

/**
 * Detalle de una novedad.
 *
 * La API solo devuelve novedades publicadas y de visibilidad publica por este
 * endpoint: un borrador responde 404, asi que aqui no hay que filtrar nada.
 */
export default async function PaginaNovedad({ params }: Parametros) {
  const { slug } = await params;
  const novedad = await novedadPorSlug(slug);
  if (!novedad) notFound();

  const otras = await novedadesPublicadas(4);
  const relacionadas = otras.datos.filter((otra) => otra.id !== novedad.id).slice(0, 3);
  const autor = novedad.autor
    ? [novedad.autor.nombre, novedad.autor.apellido].filter(Boolean).join(' ')
    : null;

  return (
    <>
      <article>
        <Contenedor className="flex max-w-3xl flex-col gap-6 py-12 sm:py-16">
          <nav aria-label="Ruta de navegación">
            <ol className="text-menor text-texto-suave flex flex-wrap items-center gap-2">
              <li>
                <Link href="/" className="underline-offset-4 hover:underline">
                  Inicio
                </Link>
              </li>
              <li className="flex items-center gap-2">
                <span aria-hidden="true">/</span>
                <Link href="/novedades" className="underline-offset-4 hover:underline">
                  Novedades
                </Link>
              </li>
            </ol>
          </nav>

          <h1 className="text-titulo-1 font-extrabold">{novedad.titulo}</h1>

          <div className="text-menor text-texto-suave flex flex-wrap items-center gap-x-4 gap-y-2">
            {novedad.publicadoEn && (
              <time dateTime={novedad.publicadoEn}>{fechaLarga(novedad.publicadoEn)}</time>
            )}
            {autor && (
              <span className="inline-flex items-center gap-1.5">
                <IconoUsuario className="size-4" />
                {autor}
              </span>
            )}
          </div>

          <p className="text-guia font-semibold">{novedad.resumen}</p>
        </Contenedor>

        {novedad.portada && (
          <Contenedor className="max-w-5xl">
            <MedioImagen
              medio={novedad.portada}
              prioridad
              tamanos="(min-width: 1024px) 64rem, 100vw"
              className="rounded-amplia"
            />
          </Contenedor>
        )}

        <Contenedor className="max-w-3xl py-12">
          <BloquesContenido contenido={novedad.cuerpo} />
        </Contenedor>
      </article>

      {relacionadas.length > 0 && (
        <Seccion fondo="sutil">
          <Contenedor className="flex flex-col gap-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className="text-titulo-3 font-extrabold">Otras novedades</h2>
              <Link href="/novedades" className={variantesBoton({ variante: 'enlace' })}>
                Ver todas
                <IconoFlechaDerecha className="size-4" />
              </Link>
            </div>
            <ul className="grid gap-6 lg:grid-cols-3">
              {relacionadas.map((otra) => (
                <li key={otra.id}>
                  <TarjetaNovedad novedad={otra} />
                </li>
              ))}
            </ul>
          </Contenedor>
        </Seccion>
      )}
    </>
  );
}
