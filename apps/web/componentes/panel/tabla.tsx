import type { ReactNode } from 'react';
import { cn } from '@plataforma/ui';

/**
 * Tabla de los listados del panel.
 *
 * Es una tabla de verdad, no una reticula de `div`: son datos tabulares y los
 * lectores de pantalla anuncian fila y columna. En movil se desplaza en
 * horizontal en vez de apilarse, que es lo que conserva la comparacion entre
 * filas cuando alguien revisa veinte registros.
 */

export function Tabla({ cabeceras, children }: { cabeceras: string[]; children: ReactNode }) {
  return (
    <div className="border-borde rounded-media overflow-x-auto border">
      <table className="w-full border-collapse text-left">
        <thead className="bg-fondo-sutil">
          <tr>
            {cabeceras.map((cabecera) => (
              <th
                key={cabecera}
                scope="col"
                className="text-micro text-texto-suave px-4 py-3 font-semibold tracking-wide whitespace-nowrap uppercase"
              >
                {cabecera}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function Fila({ children }: { children: ReactNode }) {
  return <tr className="border-borde border-t align-top">{children}</tr>;
}

export function Celda({
  children,
  className,
  ancho,
}: {
  children: ReactNode;
  className?: string;
  /** `estrecha` evita que una columna de acciones parta sus botones. */
  ancho?: 'estrecha';
}) {
  return (
    <td
      className={cn('text-menor px-4 py-3', ancho === 'estrecha' && 'whitespace-nowrap', className)}
    >
      {children}
    </td>
  );
}
