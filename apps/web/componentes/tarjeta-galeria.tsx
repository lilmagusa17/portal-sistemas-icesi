import Link from 'next/link';
import type { Galeria } from '@plataforma/types';
import { IconoImagen, Tarjeta, TarjetaCuerpo, TarjetaTexto, TarjetaTitulo } from '@plataforma/ui';
import { MedioImagen } from './medio-imagen';

/**
 * Tarjeta de galeria. El listado publico trae solo el primer item de cada
 * galeria, que se usa como portada.
 */
export function TarjetaGaleria({ galeria }: { galeria: Galeria }) {
  const portada = galeria.items[0]?.medio ?? null;

  return (
    <Tarjeta interactiva className="relative">
      <MedioImagen
        medio={portada}
        tamanos="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
      />
      <TarjetaCuerpo className="gap-2">
        <TarjetaTitulo>
          <Link
            href={`/galeria/${galeria.slug}`}
            className="hover:text-azul after:absolute after:inset-0"
          >
            {galeria.titulo}
          </Link>
        </TarjetaTitulo>
        {galeria.descripcion && (
          <TarjetaTexto className="line-clamp-2">{galeria.descripcion}</TarjetaTexto>
        )}
        <p className="text-menor text-texto-tenue inline-flex items-center gap-1.5">
          <IconoImagen className="size-4" />
          Ver galería
        </p>
      </TarjetaCuerpo>
    </Tarjeta>
  );
}
