import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '../lib/cn';

/** Ancho de lectura comun a todo el sitio. */
export function Contenedor({ className, ...resto }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8', className)} {...resto} />
  );
}

const seccion = cva('w-full py-16 sm:py-20', {
  variants: {
    fondo: {
      blanco: 'bg-blanco',
      sutil: 'bg-fondo-sutil',
      azul: 'bg-azul text-blanco',
    },
  },
  defaultVariants: { fondo: 'blanco' },
});

export type PropiedadesSeccion = HTMLAttributes<HTMLElement> & VariantProps<typeof seccion>;

export function Seccion({ className, fondo, ...resto }: PropiedadesSeccion) {
  return <section className={cn(seccion({ fondo }), className)} {...resto} />;
}

export type PropiedadesEncabezado = {
  antetitulo?: string;
  titulo: string;
  descripcion?: ReactNode;
  /** El manual permite titulares en morado siempre que sean legibles. */
  tituloEnAcento?: boolean;
  className?: string;
};

export function EncabezadoSeccion({
  antetitulo,
  titulo,
  descripcion,
  tituloEnAcento = false,
  className,
}: PropiedadesEncabezado) {
  return (
    <header className={cn('flex max-w-3xl flex-col gap-3', className)}>
      {antetitulo && (
        <p className="text-menor text-texto-suave font-semibold tracking-wide uppercase">
          {antetitulo}
        </p>
      )}
      <h2 className={cn('text-titulo-2 font-extrabold', tituloEnAcento && 'text-morado')}>
        {titulo}
      </h2>
      {descripcion && <div className="text-guia text-texto-suave">{descripcion}</div>}
    </header>
  );
}

/**
 * Bloque de color de la paleta complementaria. Siempre con texto negro:
 * ninguno de estos fondos admite texto blanco con contraste suficiente.
 */
const destacado = cva('rounded-media p-6 text-negro', {
  variants: {
    tono: {
      amarillo: 'bg-amarillo',
      verde: 'bg-verde',
      naranja: 'bg-naranja',
    },
  },
  defaultVariants: { tono: 'amarillo' },
});

export type PropiedadesDestacado = HTMLAttributes<HTMLDivElement> & VariantProps<typeof destacado>;

export function BloqueDestacado({ className, tono, ...resto }: PropiedadesDestacado) {
  return <div className={cn(destacado({ tono }), className)} {...resto} />;
}
