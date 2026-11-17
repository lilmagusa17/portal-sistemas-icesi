import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '../lib/cn';

const variantes = cva('rounded-media flex gap-3 border-l-4 p-4', {
  variants: {
    tono: {
      informacion: 'border-azul bg-fondo-sutil text-texto',
      exito: 'border-verde bg-fondo-sutil text-texto',
      atencion: 'border-naranja bg-fondo-sutil text-texto',
    },
  },
  defaultVariants: { tono: 'informacion' },
});

export type PropiedadesAlerta = HTMLAttributes<HTMLDivElement> &
  VariantProps<typeof variantes> & {
    titulo?: string;
    icono?: ReactNode;
  };

export function Alerta({ className, tono, titulo, icono, children, ...resto }: PropiedadesAlerta) {
  return (
    <div
      role={tono === 'atencion' ? 'alert' : 'status'}
      className={cn(variantes({ tono }), className)}
      {...resto}
    >
      {icono && <span className="mt-0.5 shrink-0">{icono}</span>}
      <div className="flex flex-col gap-1">
        {titulo && <p className="font-bold">{titulo}</p>}
        <div className="text-menor text-texto-suave">{children}</div>
      </div>
    </div>
  );
}
