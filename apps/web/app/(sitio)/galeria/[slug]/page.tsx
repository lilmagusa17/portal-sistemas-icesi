import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Contenedor, variantesBoton } from '@plataforma/ui';
import { CabeceraPagina } from '../../../../componentes/cabecera-pagina';
import { MedioImagen } from '../../../../componentes/medio-imagen';
import { galeriaPorSlug } from '../../../../lib/contenido';

type Parametros = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Parametros): Promise<Metadata> {
  const { slug } = await params;
  const galeria = await galeriaPorSlug(slug);
  if (!galeria) return { title: 'Galería no encontrada' };

  return {
    title: galeria.titulo,
    description: galeria.descripcion ?? 'Galería del programa de Ingeniería de Sistemas.',
  };
}

/**
 * Detalle de una galeria.
 *
 * Sin visor emergente: una retícula de figuras con su descripcion funciona sin
 * JavaScript y es lo que un lector de pantalla puede recorrer. El visor, si se
 * necesita, entra con la carga de material real en la Fase 9.
 */
export default async function PaginaGaleriaDetalle({ params }: Parametros) {
  const { slug } = await params;
  const galeria = await galeriaPorSlug(slug);
  if (!galeria) notFound();

  return (
    <>
      <CabeceraPagina
        antetitulo="Galería"
        titulo={galeria.titulo}
        descripcion={galeria.descripcion ?? undefined}
        migas={[{ href: '/galeria', etiqueta: 'Galería' }]}
      />

      <Contenedor className="flex flex-col gap-10 py-12 sm:py-16">
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {galeria.items.map((item, indice) => (
            <li key={item.id}>
              <figure className="flex flex-col gap-3">
                {item.medio.tipo === 'VIDEO' ? (
                  <video
                    controls
                    preload="metadata"
                    className="rounded-media bg-negro aspect-16/9 w-full"
                    aria-label={item.medio.alt}
                  >
                    <source src={item.medio.url} />
                    Tu navegador no puede reproducir este video.
                  </video>
                ) : (
                  <MedioImagen
                    medio={item.medio}
                    prioridad={indice < 3}
                    className="rounded-media"
                    tamanos="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  />
                )}
                {(item.titulo || item.descripcion || item.medio.credito) && (
                  <figcaption className="flex flex-col gap-1">
                    {item.titulo && <span className="font-semibold">{item.titulo}</span>}
                    {item.descripcion && (
                      <span className="text-menor text-texto-suave">{item.descripcion}</span>
                    )}
                    {item.medio.credito && (
                      <span className="text-micro text-texto-tenue">
                        Foto: {item.medio.credito}
                      </span>
                    )}
                  </figcaption>
                )}
              </figure>
            </li>
          ))}
        </ul>

        <Link href="/galeria" className={variantesBoton({ variante: 'enlace' })}>
          Volver a la galería
        </Link>
      </Contenedor>
    </>
  );
}
