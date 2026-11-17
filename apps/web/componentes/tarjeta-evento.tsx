import Link from 'next/link';
import { NOMBRE_MODALIDAD, type Evento } from '@plataforma/types';
import {
  IconoReloj,
  IconoUbicacion,
  Insignia,
  Tarjeta,
  TarjetaCuerpo,
  TarjetaTexto,
  TarjetaTitulo,
} from '@plataforma/ui';
import { diaYMes, hora } from '../lib/formato';
import { MedioImagen } from './medio-imagen';

/** Cupo restante, o `null` si el evento no tiene cupo limitado. */
export function cupoRestante(evento: Evento): number | null {
  if (evento.cupo === null || evento.cupo === undefined) return null;
  return Math.max(0, evento.cupo - (evento._count?.registros ?? 0));
}

export function TarjetaEvento({
  evento,
  conPortada = true,
}: {
  evento: Evento;
  conPortada?: boolean;
}) {
  const { dia, mes } = diaYMes(evento.inicioEn);
  const restante = cupoRestante(evento);

  return (
    <Tarjeta interactiva className="relative">
      {conPortada && (
        <MedioImagen
          medio={evento.portada}
          tamanos="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
        />
      )}
      <TarjetaCuerpo className="gap-4">
        <div className="flex items-start gap-4">
          {/* Bloque de fecha: el dato que la gente busca primero en un evento. */}
          <div className="bg-azul text-blanco rounded-sutil flex size-14 shrink-0 flex-col items-center justify-center leading-none">
            <span className="text-titulo-4 font-extrabold">{dia}</span>
            <span className="text-micro font-semibold">{mes}</span>
          </div>
          <div className="flex flex-col gap-1">
            <TarjetaTitulo className="text-titulo-4">
              <Link
                href={`/eventos/${evento.slug}`}
                className="hover:text-azul after:absolute after:inset-0"
              >
                {evento.titulo}
              </Link>
            </TarjetaTitulo>
            <p className="text-menor text-texto-suave inline-flex items-center gap-1.5">
              <IconoReloj className="size-4" />
              {hora(evento.inicioEn)}
            </p>
          </div>
        </div>

        {evento.resumen && <TarjetaTexto className="line-clamp-2">{evento.resumen}</TarjetaTexto>}

        <div className="flex flex-wrap items-center gap-2">
          <Insignia tono="morado">{NOMBRE_MODALIDAD[evento.modalidad]}</Insignia>
          {restante !== null && (
            <Insignia tono={restante === 0 ? 'naranja' : 'neutro'}>
              {restante === 0 ? 'Cupo lleno' : `${restante} cupos`}
            </Insignia>
          )}
          {evento.lugar && (
            <span className="text-menor text-texto-suave inline-flex items-center gap-1.5">
              <IconoUbicacion className="size-4" />
              {evento.lugar}
            </span>
          )}
        </div>
      </TarjetaCuerpo>
    </Tarjeta>
  );
}
