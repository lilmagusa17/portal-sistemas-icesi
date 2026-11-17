'use client';

import { useEffect } from 'react';
import { Boton, Contenedor } from '@plataforma/ui';

/**
 * Pantalla de error del sitio publico.
 *
 * Al visitante se le dice que algo falló y se le ofrece reintentar; el detalle
 * tecnico va al log, no a la pagina. `digest` es el identificador que Next
 * asigna al error en el servidor: sirve para cruzarlo con los logs sin exponer
 * el mensaje original.
 */
export default function ErrorDelSitio({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Error en el sitio publico:', error);
  }, [error]);

  return (
    <Contenedor className="flex max-w-2xl flex-col items-start gap-6 py-20 sm:py-28">
      <h1 className="text-titulo-1 font-extrabold">Algo salió mal</h1>
      <p className="text-guia text-texto-suave">
        No pudimos cargar esta página. Puede ser un problema momentáneo: vuelve a intentarlo en un
        momento.
      </p>
      <Boton onClick={reset} tamano="grande">
        Reintentar
      </Boton>
      {error.digest && <p className="text-micro text-texto-tenue">Referencia: {error.digest}</p>}
    </Contenedor>
  );
}
