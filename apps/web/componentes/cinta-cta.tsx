import Link from 'next/link';
import type { Route } from 'next';
import { Contenedor, Seccion, cn, variantesBoton } from '@plataforma/ui';

/**
 * Cierre de pagina con fondo azul y una sola accion principal.
 *
 * Sobre azul solo el blanco tiene contraste suficiente (5.49:1), asi que el
 * boton de este bloque es blanco con texto azul y no una variante de la paleta
 * complementaria.
 */
export function CintaCta({
  titulo,
  descripcion,
  accion,
}: {
  titulo: string;
  descripcion: string;
  accion: { href: Route; etiqueta: string };
}) {
  return (
    <Seccion fondo="azul">
      <Contenedor className="flex flex-col items-start gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex max-w-2xl flex-col gap-3">
          <h2 className="text-titulo-2 font-extrabold">{titulo}</h2>
          <p className="text-guia opacity-90">{descripcion}</p>
        </div>
        <Link
          href={accion.href}
          className={cn(
            variantesBoton({ tamano: 'grande' }),
            'bg-blanco text-azul hover:bg-amarillo hover:text-negro shrink-0',
          )}
        >
          {accion.etiqueta}
        </Link>
      </Contenedor>
    </Seccion>
  );
}
