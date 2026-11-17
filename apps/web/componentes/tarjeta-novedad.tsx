import Link from 'next/link';
import type { Novedad } from '@plataforma/types';
import {
  IconoFlechaDerecha,
  Tarjeta,
  TarjetaCuerpo,
  TarjetaTexto,
  TarjetaTitulo,
} from '@plataforma/ui';
import { fechaLarga } from '../lib/formato';
import { MedioImagen } from './medio-imagen';

/**
 * Tarjeta de novedad.
 *
 * Toda la tarjeta es un enlace: el titulo lleva el `<Link>` y un pseudo
 * elemento extiende el area clicable al resto. Asi el lector de pantalla
 * anuncia un solo enlace con el titulo como nombre, en vez de tres enlaces al
 * mismo sitio.
 */
export function TarjetaNovedad({
  novedad,
  prioridad = false,
}: {
  novedad: Novedad;
  prioridad?: boolean;
}) {
  return (
    <Tarjeta interactiva className="relative">
      <MedioImagen
        medio={novedad.portada}
        prioridad={prioridad}
        tamanos="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
      />
      <TarjetaCuerpo>
        {novedad.publicadoEn && (
          <p className="text-micro text-texto-tenue font-semibold tracking-wide uppercase">
            {fechaLarga(novedad.publicadoEn)}
          </p>
        )}
        <TarjetaTitulo>
          <Link
            href={`/novedades/${novedad.slug}`}
            className="hover:text-azul after:absolute after:inset-0"
          >
            {novedad.titulo}
          </Link>
        </TarjetaTitulo>
        <TarjetaTexto className="line-clamp-3">{novedad.resumen}</TarjetaTexto>
        <p className="text-menor text-azul mt-1 inline-flex items-center gap-2 font-semibold">
          Leer más
          <IconoFlechaDerecha className="size-4" />
        </p>
      </TarjetaCuerpo>
    </Tarjeta>
  );
}
