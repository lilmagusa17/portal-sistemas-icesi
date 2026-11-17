import type { HTMLAttributes } from 'react';
import { cn } from '../lib/cn';

type PropiedadesDiv = HTMLAttributes<HTMLDivElement>;

export type PropiedadesTarjeta = PropiedadesDiv & {
  /** Agrega sombra al pasar el cursor. Usar solo si toda la tarjeta es un enlace. */
  interactiva?: boolean;
};

export function Tarjeta({ className, interactiva = false, ...resto }: PropiedadesTarjeta) {
  return (
    <div
      className={cn(
        'rounded-media border-borde bg-blanco flex flex-col overflow-hidden border',
        interactiva && 'hover:shadow-tarjeta transition-shadow duration-200',
        className,
      )}
      {...resto}
    />
  );
}

export function TarjetaCuerpo({ className, ...resto }: PropiedadesDiv) {
  return <div className={cn('flex flex-col gap-3 p-6', className)} {...resto} />;
}

export function TarjetaTitulo({ className, ...resto }: HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn('text-titulo-4 font-bold', className)} {...resto} />;
}

export function TarjetaTexto({ className, ...resto }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn('text-menor text-texto-suave', className)} {...resto} />;
}

export function TarjetaPie({ className, ...resto }: PropiedadesDiv) {
  return (
    <div
      className={cn('border-borde mt-auto flex items-center gap-3 border-t px-6 py-4', className)}
      {...resto}
    />
  );
}
