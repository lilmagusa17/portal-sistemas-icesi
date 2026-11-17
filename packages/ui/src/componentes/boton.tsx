import { cva, type VariantProps } from 'class-variance-authority';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '../lib/cn';

/**
 * Boton del sistema visual Icesi.
 *
 * Solo el azul y el morado pueden llevar texto blanco encima (ver
 * scripts/verificar-contraste.mjs). El resto de la paleta complementaria se
 * reserva para fondos de bloque, no para botones.
 */
const variantes = cva(
  [
    'inline-flex items-center justify-center gap-2',
    'font-semibold whitespace-nowrap',
    'rounded-sutil border border-transparent',
    'transition-colors duration-150',
    'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-azul',
    'disabled:pointer-events-none disabled:opacity-45',
  ],
  {
    variants: {
      variante: {
        primario: 'bg-azul text-blanco hover:bg-morado',
        secundario: 'border-azul bg-blanco text-azul hover:bg-azul hover:text-blanco',
        fantasma: 'bg-transparent text-azul hover:bg-fondo-sutil',
        enlace: 'h-auto rounded-nulo p-0 text-azul underline underline-offset-4 hover:text-morado',
      },
      tamano: {
        pequeno: 'h-9 px-3 text-menor',
        medio: 'h-11 px-5 text-base',
        grande: 'h-13 px-7 text-guia',
      },
      ancho: {
        auto: '',
        completo: 'w-full',
      },
    },
    defaultVariants: {
      variante: 'primario',
      tamano: 'medio',
      ancho: 'auto',
    },
  },
);

export type PropiedadesBoton = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof variantes> & {
    iconoIzquierda?: ReactNode;
    iconoDerecha?: ReactNode;
  };

export function Boton({
  className,
  variante,
  tamano,
  ancho,
  iconoIzquierda,
  iconoDerecha,
  children,
  type = 'button',
  ...resto
}: PropiedadesBoton) {
  return (
    <button
      type={type}
      className={cn(variantes({ variante, tamano, ancho }), className)}
      {...resto}
    >
      {iconoIzquierda}
      {children}
      {iconoDerecha}
    </button>
  );
}

export { variantes as variantesBoton };
