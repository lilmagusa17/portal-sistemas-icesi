import type { ReactNode } from 'react';
import { cn } from '@plataforma/ui';

/**
 * Hueco cuando una seccion todavia no tiene contenido publicado.
 *
 * Aparece tambien si la API no responde: el cliente devuelve listados vacios en
 * vez de lanzar, para que el sitio no se caiga por una seccion. El texto habla
 * al visitante, no al desarrollador.
 */
export function EstadoVacio({
  titulo,
  descripcion,
  icono,
  accion,
  className,
}: {
  titulo: string;
  descripcion?: string;
  icono?: ReactNode;
  /** Salida del hueco: el enlace o boton que si tiene algo que hacer. */
  accion?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'border-borde rounded-media bg-fondo-sutil flex flex-col items-start gap-2 border border-dashed p-8',
        className,
      )}
    >
      {icono && <div className="text-gris-1">{icono}</div>}
      <p className="text-titulo-4 font-bold">{titulo}</p>
      {descripcion && <p className="text-texto-suave max-w-prose">{descripcion}</p>}
      {accion && <div className="pt-2">{accion}</div>}
    </div>
  );
}
