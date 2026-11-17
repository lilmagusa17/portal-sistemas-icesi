import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes } from 'react';
import { cn } from '../lib/cn';

/**
 * Etiqueta corta de estado o categoria.
 *
 * Los tonos de la paleta complementaria se usan como fondo con texto negro:
 * ningun color complementario sirve como color de texto sobre blanco.
 */
const variantes = cva(
  'inline-flex items-center gap-1.5 rounded-sutil px-2.5 py-1 text-micro font-semibold',
  {
    variants: {
      tono: {
        azul: 'bg-azul text-blanco',
        morado: 'bg-morado text-blanco',
        verde: 'bg-verde text-negro',
        amarillo: 'bg-amarillo text-negro',
        naranja: 'bg-naranja text-negro',
        neutro: 'border border-borde bg-fondo-sutil text-texto-suave',
      },
    },
    defaultVariants: { tono: 'neutro' },
  },
);

export type PropiedadesInsignia = HTMLAttributes<HTMLSpanElement> & VariantProps<typeof variantes>;

export function Insignia({ className, tono, ...resto }: PropiedadesInsignia) {
  return <span className={cn(variantes({ tono }), className)} {...resto} />;
}
