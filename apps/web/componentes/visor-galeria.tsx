'use client';

import Image from 'next/image';
import type { MedioPublico } from '@plataforma/types';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Boton, IconoCerrar, IconoFlechaDerecha } from '@plataforma/ui';
import { cargadorCloudinary, esDeCloudinary, esSvg } from '../lib/medios';

/**
 * Visor a pantalla completa de una galeria.
 *
 * **Es una mejora, no el mecanismo.** La retícula la pinta el servidor y cada
 * figura es un enlace al archivo. Sin JavaScript —o antes de que cargue— un
 * clic abre la foto en el navegador, que es una forma perfectamente razonable
 * de verla. Lo que hace este componente es interceptar ese clic cuando puede
 * ofrecer algo mejor. Por eso envuelve a la retícula en vez de dibujarla: el
 * contenido sigue siendo HTML del servidor.
 *
 * **Teclado.** Se usa `<dialog>` con `showModal()`, que es lo unico que da
 * gratis y bien hecho el cierre con Escape, el foco atrapado dentro del visor
 * y el fondo inerte. Encima se agregan las flechas para pasar de foto, y Inicio
 * y Fin para ir a la primera y la ultima.
 *
 * **Lo que se ve.** `object-contain`: una foto vertical en un visor horizontal
 * se ve entera, con bandas a los lados. Recortar aqui no tendria sentido,
 * porque abrir el visor es justamente pedir ver la foto completa.
 */

export type ItemDeVisor = {
  id: string;
  medio: MedioPublico;
  titulo: string | null;
  descripcion: string | null;
};

export function VisorGaleria({
  items,
  children,
}: {
  items: ItemDeVisor[];
  children: React.ReactNode;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const reticula = useRef<HTMLDivElement>(null);
  const [abierto, setAbierto] = useState<number | null>(null);

  const total = items.length;
  const item = abierto === null ? null : items[abierto];

  /** Pasa de foto dando la vuelta: de la ultima a la primera y al reves. */
  const mover = useCallback(
    (salto: number) =>
      setAbierto((indice) => (indice === null ? null : (indice + salto + total) % total)),
    [total],
  );

  /**
   * Abrir y cerrar el `<dialog>` de verdad, no solo pintarlo.
   *
   * Un `<dialog>` con `open` puesto a mano no es modal: no atrapa el foco ni
   * hace inerte lo de atras. `showModal()` si, y es la unica forma de que el
   * visor se comporte como un visor para quien navega con teclado.
   */
  useEffect(() => {
    const elemento = dialogo.current;
    if (!elemento) return;

    if (abierto === null) {
      if (elemento.open) elemento.close();
      return;
    }

    if (!elemento.open) elemento.showModal();
  }, [abierto]);

  /** El fondo de la pagina no se desplaza mientras el visor esta encima. */
  useEffect(() => {
    if (abierto === null) return;

    const anterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = anterior;
    };
  }, [abierto]);

  /**
   * Un solo manejador en la retícula en vez de uno por figura.
   *
   * Los enlaces los pinta el servidor; aqui solo se mira si el clic cayo en
   * uno. Se respetan el clic con Ctrl o Cmd y el del boton central, que son la
   * forma de abrir en otra pestana: quitarle eso a alguien para mostrarle un
   * visor seria empeorarle la pagina.
   */
  function alHacerClic(evento: React.MouseEvent<HTMLDivElement>) {
    if (evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.button !== 0) return;

    const destino = evento.target as HTMLElement;
    const enlace = destino.closest<HTMLElement>('[data-indice]');
    if (!enlace || !reticula.current?.contains(enlace)) return;

    const indice = Number(enlace.dataset.indice);
    if (!Number.isInteger(indice) || indice < 0 || indice >= total) return;

    evento.preventDefault();
    setAbierto(indice);
  }

  function alTeclear(evento: React.KeyboardEvent<HTMLDialogElement>) {
    switch (evento.key) {
      case 'ArrowRight':
        evento.preventDefault();
        mover(1);
        break;
      case 'ArrowLeft':
        evento.preventDefault();
        mover(-1);
        break;
      case 'Home':
        evento.preventDefault();
        setAbierto(0);
        break;
      case 'End':
        evento.preventDefault();
        setAbierto(total - 1);
        break;
      default:
        break;
    }
  }

  return (
    <>
      <div ref={reticula} onClick={alHacerClic}>
        {children}
      </div>

      <dialog
        ref={dialogo}
        // `close` tambien lo dispara Escape, que es quien cierra de verdad:
        // sin esto el dialogo se cerraria y el estado seguiria diciendo que
        // esta abierto, y el siguiente clic no haria nada.
        onClose={() => setAbierto(null)}
        onKeyDown={alTeclear}
        /*
          Sin cerrar al hacer clic en el fondo, a proposito. Aqui no hay tal
          fondo: la imagen ocupa toda la zona central y `object-contain` deja
          las bandas vacias dentro del propio elemento, asi que un clic al lado
          de la foto sigue siendo un clic sobre la imagen. Se probo y no
          cerraba; prometer una salida que no funciona es peor que no tenerla.
          Las salidas son Escape y el boton Cerrar, que si funcionan siempre.
        */
        aria-label="Visor de la galería"
        className="bg-negro/95 backdrop:bg-negro/80 text-blanco fixed inset-0 m-0 h-full max-h-none w-full max-w-none p-0"
      >
        {item && (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-4 p-4">
              <p className="text-menor text-blanco/80" aria-live="polite">
                {abierto! + 1} de {total}
              </p>
              <Boton
                variante="fantasma"
                tamano="pequeno"
                onClick={() => setAbierto(null)}
                className="text-blanco hover:bg-blanco/15"
              >
                <IconoCerrar className="size-5" />
                Cerrar
              </Boton>
            </div>

            <div className="relative min-h-0 flex-1">
              <Image
                // La `key` obliga a montar una imagen nueva al pasar de foto.
                // Sin ella, React reusa el elemento y el navegador deja la
                // anterior en pantalla hasta que la siguiente termina de
                // cargar, que se ve como si el visor se hubiera trabado.
                key={item.medio.id}
                src={item.medio.url}
                alt={item.medio.alt}
                fill
                sizes="100vw"
                {...(esDeCloudinary(item.medio.url) ? { loader: cargadorCloudinary } : {})}
                unoptimized={esSvg(item.medio.url)}
                className="object-contain"
              />

              <ControlDeVisor direccion="anterior" onClick={() => mover(-1)} />
              <ControlDeVisor direccion="siguiente" onClick={() => mover(1)} />
            </div>

            <div className="flex flex-col gap-1 p-4 text-center">
              {item.titulo && <p className="font-semibold">{item.titulo}</p>}
              <p className="text-menor text-blanco/80">{item.descripcion ?? item.medio.alt}</p>
              {item.medio.credito && (
                <p className="text-micro text-blanco/60">Foto: {item.medio.credito}</p>
              )}
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}

/**
 * Flecha de pasar foto.
 *
 * Es un boton con nombre accesible, no un icono suelto: quien use un lector de
 * pantalla oye "Foto anterior", no "imagen". Para la vista, el icono alcanza.
 */
function ControlDeVisor({
  direccion,
  onClick,
}: {
  direccion: 'anterior' | 'siguiente';
  onClick: () => void;
}) {
  const esAnterior = direccion === 'anterior';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={esAnterior ? 'Foto anterior' : 'Foto siguiente'}
      className={`focus-visible:outline-blanco bg-blanco/10 hover:bg-blanco/25 absolute top-1/2 -translate-y-1/2 rounded-full p-3 transition focus-visible:outline-3 focus-visible:outline-offset-2 ${
        esAnterior ? 'left-3' : 'right-3'
      }`}
    >
      <IconoFlechaDerecha className={`size-6 ${esAnterior ? 'rotate-180' : ''}`} />
    </button>
  );
}
