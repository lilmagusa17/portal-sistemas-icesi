'use client';

import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react';
import { cn } from '../lib/cn';

const CLASES_CONTROL = [
  'w-full rounded-sutil border border-borde-fuerte bg-blanco',
  'px-3 py-2.5 text-base text-texto',
  'placeholder:text-texto-tenue',
  'transition-colors duration-150',
  'focus:border-azul focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-azul',
  'disabled:cursor-not-allowed disabled:bg-fondo-sutil disabled:text-texto-tenue',
  'aria-[invalid=true]:border-naranja',
].join(' ');

type Comunes = {
  etiqueta: string;
  ayuda?: ReactNode;
  error?: string;
  /** Oculta la etiqueta visualmente pero la deja para lectores de pantalla. */
  etiquetaOculta?: boolean;
};

function Envoltura({
  idControl,
  idAyuda,
  idError,
  etiqueta,
  etiquetaOculta,
  ayuda,
  error,
  children,
}: Comunes & {
  idControl: string;
  idAyuda: string;
  idError: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={idControl}
        className={cn('text-menor text-texto font-semibold', etiquetaOculta && 'sr-only')}
      >
        {etiqueta}
      </label>
      {ayuda && (
        <p id={idAyuda} className="text-menor text-texto-suave">
          {ayuda}
        </p>
      )}
      {children}
      {error && (
        <p id={idError} role="alert" className="text-menor text-naranja font-semibold">
          {error}
        </p>
      )}
    </div>
  );
}

export type PropiedadesCampo = Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> & Comunes;

export function Campo({
  etiqueta,
  etiquetaOculta,
  ayuda,
  error,
  className,
  ...resto
}: PropiedadesCampo) {
  const base = useId();
  const idControl = `${base}-control`;
  const idAyuda = `${base}-ayuda`;
  const idError = `${base}-error`;

  return (
    <Envoltura
      idControl={idControl}
      idAyuda={idAyuda}
      idError={idError}
      etiqueta={etiqueta}
      etiquetaOculta={etiquetaOculta}
      ayuda={ayuda}
      error={error}
    >
      <input
        id={idControl}
        aria-invalid={error ? true : undefined}
        aria-describedby={cn(ayuda && idAyuda, error && idError) || undefined}
        className={cn(CLASES_CONTROL, className)}
        {...resto}
      />
    </Envoltura>
  );
}

export type PropiedadesAreaTexto = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> &
  Comunes;

export function AreaTexto({
  etiqueta,
  etiquetaOculta,
  ayuda,
  error,
  className,
  rows = 4,
  ...resto
}: PropiedadesAreaTexto) {
  const base = useId();
  const idControl = `${base}-control`;
  const idAyuda = `${base}-ayuda`;
  const idError = `${base}-error`;

  return (
    <Envoltura
      idControl={idControl}
      idAyuda={idAyuda}
      idError={idError}
      etiqueta={etiqueta}
      etiquetaOculta={etiquetaOculta}
      ayuda={ayuda}
      error={error}
    >
      <textarea
        id={idControl}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={cn(ayuda && idAyuda, error && idError) || undefined}
        className={cn(CLASES_CONTROL, 'resize-y', className)}
        {...resto}
      />
    </Envoltura>
  );
}
