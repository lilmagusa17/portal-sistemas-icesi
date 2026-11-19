'use client';

import { useId } from 'react';
import type { MedioAdmin } from '@plataforma/types';

/**
 * Lista desplegable con valor distinto de la etiqueta.
 *
 * El `Seleccion` del design system usa el mismo texto como valor y como
 * etiqueta, que sirve para opciones escritas por una persona ("Cali") pero no
 * para las constantes de la API: lo que viaja es `PUBLICADO` y lo que se lee,
 * "Publicado".
 */
export function Selector({
  etiqueta,
  name,
  opciones,
  valorInicial,
  marcador,
  ayuda,
}: {
  etiqueta: string;
  name: string;
  opciones: { valor: string; etiqueta: string }[];
  valorInicial?: string;
  /** Primera opcion, con valor vacio. Sin ella no se puede dejar sin elegir. */
  marcador?: string;
  ayuda?: string;
}) {
  const base = useId();
  const id = `${base}-${name}`;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-menor text-texto font-semibold">
        {etiqueta}
      </label>
      {ayuda && <p className="text-menor text-texto-suave">{ayuda}</p>}
      <select
        id={id}
        name={name}
        defaultValue={valorInicial ?? ''}
        className="border-borde-fuerte bg-blanco rounded-sutil text-texto focus:border-azul focus-visible:outline-azul w-full border px-3 py-2.5 text-base transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-1"
      >
        {marcador !== undefined && <option value="">{marcador}</option>}
        {opciones.map((opcion) => (
          <option key={opcion.valor} value={opcion.valor}>
            {opcion.etiqueta}
          </option>
        ))}
      </select>
    </div>
  );
}

/**
 * Elige un archivo de la biblioteca.
 *
 * No hay subida de archivos todavia —eso entra con Cloudinary en la Fase 9—,
 * asi que aqui solo se escoge entre lo que ya esta registrado. El texto
 * alternativo es lo que se muestra como nombre: es el dato obligatorio de cada
 * medio y describe la imagen mejor que un identificador.
 */
export function SelectorMedio({
  medios,
  name = 'portadaId',
  etiqueta = 'Portada',
  valorInicial,
}: {
  medios: MedioAdmin[];
  name?: string;
  etiqueta?: string;
  valorInicial?: string | null;
}) {
  return (
    <Selector
      etiqueta={etiqueta}
      name={name}
      marcador="Sin imagen"
      ayuda={
        medios.length === 0
          ? 'La biblioteca está vacía. Registra un archivo en Biblioteca para poder elegirlo.'
          : 'Se elige entre los archivos registrados en la biblioteca.'
      }
      valorInicial={valorInicial ?? ''}
      opciones={medios.map((medio) => ({
        valor: medio.id,
        etiqueta: `${medio.alt}${medio.tipo === 'VIDEO' ? ' (video)' : ''}`,
      }))}
    />
  );
}
