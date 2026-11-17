'use client';

import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';
import { cn } from '../lib/cn';

/**
 * Controles de opcion: casilla y lista.
 *
 * Van aparte de `Campo` porque su estructura es distinta: la casilla lleva la
 * etiqueta a la derecha del control y la lista necesita sus `option`. Ambos
 * comparten el mismo foco visible y el mismo tratamiento del error.
 */

const FOCO = 'focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-azul';

export type PropiedadesCasilla = Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'type'> & {
  etiqueta: ReactNode;
  ayuda?: ReactNode;
  error?: string;
};

export function Casilla({ etiqueta, ayuda, error, className, ...resto }: PropiedadesCasilla) {
  const base = useId();
  const idControl = `${base}-control`;
  const idAyuda = `${base}-ayuda`;
  const idError = `${base}-error`;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-start gap-3">
        <input
          id={idControl}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={cn(ayuda && idAyuda, error && idError) || undefined}
          className={cn(
            'mt-0.5 size-5 shrink-0 cursor-pointer rounded-nulo',
            'border-borde-fuerte accent-azul',
            FOCO,
            error && 'outline-2 outline-naranja',
            className,
          )}
          {...resto}
        />
        <label htmlFor={idControl} className="text-menor text-texto cursor-pointer">
          {etiqueta}
        </label>
      </div>
      {ayuda && (
        <p id={idAyuda} className="text-menor text-texto-suave pl-8">
          {ayuda}
        </p>
      )}
      {error && (
        <p id={idError} role="alert" className="text-menor text-naranja pl-8 font-semibold">
          {error}
        </p>
      )}
    </div>
  );
}

export type PropiedadesSeleccion = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> & {
  etiqueta: string;
  opciones: readonly string[];
  /** Texto de la opcion vacia. Si falta, no se ofrece opcion vacia. */
  marcador?: string;
  ayuda?: ReactNode;
  error?: string;
};

export function Seleccion({
  etiqueta,
  opciones,
  marcador,
  ayuda,
  error,
  className,
  ...resto
}: PropiedadesSeleccion) {
  const base = useId();
  const idControl = `${base}-control`;
  const idAyuda = `${base}-ayuda`;
  const idError = `${base}-error`;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={idControl} className="text-menor text-texto font-semibold">
        {etiqueta}
      </label>
      {ayuda && (
        <p id={idAyuda} className="text-menor text-texto-suave">
          {ayuda}
        </p>
      )}
      <select
        id={idControl}
        aria-invalid={error ? true : undefined}
        aria-describedby={cn(ayuda && idAyuda, error && idError) || undefined}
        className={cn(
          'border-borde-fuerte bg-blanco w-full rounded-sutil border',
          'text-texto px-3 py-2.5 text-base',
          'transition-colors duration-150 focus:border-azul',
          FOCO,
          'aria-[invalid=true]:border-naranja',
          className,
        )}
        {...resto}
      >
        {marcador !== undefined && <option value="">{marcador}</option>}
        {opciones.map((opcion) => (
          <option key={opcion} value={opcion}>
            {opcion}
          </option>
        ))}
      </select>
      {error && (
        <p id={idError} role="alert" className="text-menor text-naranja font-semibold">
          {error}
        </p>
      )}
    </div>
  );
}
