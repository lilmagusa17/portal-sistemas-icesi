import type { Route } from 'next';
import Link from 'next/link';
import { cn, variantesBoton } from '@plataforma/ui';

/**
 * Paginacion de listados.
 *
 * Son enlaces, no botones: cada pagina tiene direccion propia, se puede
 * compartir y funciona sin JavaScript. Muestra solo anterior / siguiente mas
 * la posicion, que alcanza para listados de este tamano y evita una barra de
 * numeros que no cabe en movil.
 */
export function Paginador({
  base,
  meta,
  parametros,
}: {
  base: Route;
  meta: { pagina: number; paginas: number };
  /** Filtros vigentes del listado: sin esto, pasar de pagina los perderia. */
  parametros?: Record<string, string | undefined>;
}) {
  if (meta.paginas <= 1) return null;

  const anterior = meta.pagina - 1;
  const siguiente = meta.pagina + 1;

  const direccion = (numero: number) => {
    const consulta = new URLSearchParams();
    for (const [clave, valor] of Object.entries(parametros ?? {})) {
      if (valor) consulta.set(clave, valor);
    }
    if (numero > 1) consulta.set('pagina', String(numero));
    const cadena = consulta.toString();
    return (cadena ? `${base}?${cadena}` : base) as Route;
  };

  return (
    <nav aria-label="Paginación" className="flex items-center justify-between gap-4">
      {anterior >= 1 ? (
        <Link href={direccion(anterior)} className={variantesBoton({ variante: 'secundario' })}>
          Anterior
        </Link>
      ) : (
        <span
          className={cn(
            variantesBoton({ variante: 'secundario' }),
            'pointer-events-none opacity-45',
          )}
        >
          Anterior
        </span>
      )}

      <p className="text-menor text-texto-suave">
        Página {meta.pagina} de {meta.paginas}
      </p>

      {siguiente <= meta.paginas ? (
        <Link href={direccion(siguiente)} className={variantesBoton({ variante: 'secundario' })}>
          Siguiente
        </Link>
      ) : (
        <span
          className={cn(
            variantesBoton({ variante: 'secundario' }),
            'pointer-events-none opacity-45',
          )}
        >
          Siguiente
        </span>
      )}
    </nav>
  );
}
