import type { Route } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Contenedor } from '@plataforma/ui';

/**
 * Encabezado de las paginas internas: ruta de migas, titulo y entradilla.
 *
 * Las migas se reciben ya armadas porque cada pagina conoce su jerarquia; aqui
 * solo se dibujan dentro de un `nav` con su etiqueta, como pide el patron de
 * navegacion accesible.
 */
export type Miga = { href: Route; etiqueta: string };

export function CabeceraPagina({
  antetitulo,
  titulo,
  descripcion,
  migas = [],
  acciones,
}: {
  antetitulo?: string;
  titulo: string;
  descripcion?: ReactNode;
  migas?: Miga[];
  acciones?: ReactNode;
}) {
  return (
    <div className="bg-fondo-sutil border-borde border-b">
      <Contenedor className="flex flex-col gap-5 py-12 sm:py-16">
        {migas.length > 0 && (
          <nav aria-label="Ruta de navegación">
            <ol className="text-menor text-texto-suave flex flex-wrap items-center gap-2">
              <li>
                <Link href="/" className="underline-offset-4 hover:underline">
                  Inicio
                </Link>
              </li>
              {migas.map((miga) => (
                <li key={miga.href} className="flex items-center gap-2">
                  <span aria-hidden="true">/</span>
                  <Link href={miga.href} className="underline-offset-4 hover:underline">
                    {miga.etiqueta}
                  </Link>
                </li>
              ))}
            </ol>
          </nav>
        )}

        {antetitulo && (
          <p className="text-menor text-azul font-semibold tracking-wide uppercase">{antetitulo}</p>
        )}
        <h1 className="text-titulo-1 max-w-4xl font-extrabold">{titulo}</h1>
        {descripcion && <div className="text-guia text-texto-suave max-w-3xl">{descripcion}</div>}
        {acciones && <div className="flex flex-wrap gap-3">{acciones}</div>}
      </Contenedor>
    </div>
  );
}
