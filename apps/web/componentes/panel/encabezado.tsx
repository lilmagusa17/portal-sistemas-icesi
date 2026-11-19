import type { ReactNode } from 'react';

/** Titulo de una pantalla del panel, con su accion principal a la derecha. */
export function EncabezadoPanel({
  titulo,
  descripcion,
  acciones,
}: {
  titulo: string;
  descripcion?: string;
  acciones?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-titulo-2 font-extrabold">{titulo}</h1>
        {descripcion && <p className="text-texto-suave max-w-2xl">{descripcion}</p>}
      </div>
      {acciones && <div className="flex flex-wrap gap-3">{acciones}</div>}
    </div>
  );
}
