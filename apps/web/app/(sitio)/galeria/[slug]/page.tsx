import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Contenedor, variantesBoton } from '@plataforma/ui';
import { CabeceraPagina } from '../../../../componentes/cabecera-pagina';
import { MedioImagen } from '../../../../componentes/medio-imagen';
import { MedioVideo } from '../../../../componentes/medio-video';
import { VisorGaleria, type ItemDeVisor } from '../../../../componentes/visor-galeria';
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
 * La retícula la pinta el servidor y cada foto es un enlace al archivo: eso
 * funciona sin JavaScript y es lo que recorre un lector de pantalla. Encima,
 * `VisorGaleria` intercepta el clic para abrir el visor a pantalla completa,
 * con flechas y Escape. Si el visor no carga, la pagina no pierde nada.
 *
 * Los huecos son cuadrados aunque las fotos no lo sean: en la misma galeria
 * hay fotos de grupo horizontales y verticales de telefono, y una retícula de
 * alturas distintas se lee como un error. El recorte es solo del hueco; el
 * visor muestra la foto entera.
 *
 * Los videos no entran al visor: un video tiene sus propios controles y
 * meterlo en un carrusel con flechas es pelearse con ellos.
 */
export default async function PaginaGaleriaDetalle({ params }: Parametros) {
  const { slug } = await params;
  const galeria = await galeriaPorSlug(slug);
  if (!galeria) notFound();

  const imagenes: ItemDeVisor[] = galeria.items
    .filter((item) => item.medio.tipo !== 'VIDEO')
    .map((item) => ({
      id: item.id,
      medio: item.medio,
      titulo: item.titulo,
      descripcion: item.descripcion,
    }));

  /** Posicion dentro del visor, que no es la de la galeria si hay videos. */
  const posicionEnVisor = new Map(imagenes.map((imagen, indice) => [imagen.id, indice]));

  return (
    <>
      <CabeceraPagina
        antetitulo="Galería"
        titulo={galeria.titulo}
        descripcion={galeria.descripcion ?? undefined}
        migas={[{ href: '/galeria', etiqueta: 'Galería' }]}
      />

      <Contenedor className="flex flex-col gap-10 py-12 sm:py-16">
        {imagenes.length > 0 && (
          <p className="text-menor text-texto-suave">
            Abre una foto para verla completa. Con el teclado: flechas para pasar y Escape para
            cerrar.
          </p>
        )}

        <VisorGaleria items={imagenes}>
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {galeria.items.map((item, indice) => (
              <li key={item.id}>
                <figure className="flex flex-col gap-3">
                  {item.medio.tipo === 'VIDEO' ? (
                    <MedioVideo medio={item.medio} className="rounded-media" />
                  ) : (
                    <a
                      // `data-indice` es lo que lee el visor para saber que
                      // foto abrio. El `href` es la salida sin JavaScript.
                      data-indice={posicionEnVisor.get(item.id)}
                      href={item.medio.url}
                      className="focus-visible:outline-azul rounded-media block focus-visible:outline-3 focus-visible:outline-offset-2"
                    >
                      <MedioImagen
                        medio={item.medio}
                        proporcion="cuadrada"
                        prioridad={indice < 3}
                        className="rounded-media"
                        tamanos="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                      />
                      <span className="sr-only">Ver {item.medio.alt} a pantalla completa</span>
                    </a>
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
        </VisorGaleria>

        <Link href="/galeria" className={variantesBoton({ variante: 'enlace' })}>
          Volver a la galería
        </Link>
      </Contenedor>
    </>
  );
}
