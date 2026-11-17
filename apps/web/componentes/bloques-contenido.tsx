import { leerBloques, type Bloque } from '@plataforma/types';
import { BloqueDestacado, cn } from '@plataforma/ui';

/**
 * Renderiza el contenido de forma libre de una pagina o una novedad.
 *
 * El JSON se valida con `leerBloques` antes de dibujarse: un bloque que no
 * encaje en el esquema se descarta y el resto del articulo se muestra igual.
 */

function BloqueUnico({ bloque }: { bloque: Bloque }) {
  switch (bloque.tipo) {
    case 'titulo': {
      const Etiqueta = bloque.nivel === 3 ? 'h3' : 'h2';
      return (
        <Etiqueta
          className={cn(
            'mt-4 font-extrabold',
            bloque.nivel === 3 ? 'text-titulo-4' : 'text-titulo-3',
          )}
        >
          {bloque.texto}
        </Etiqueta>
      );
    }

    case 'parrafo':
      return <p className="text-guia text-texto-suave">{bloque.texto}</p>;

    case 'lista':
      return (
        <ul className="text-guia text-texto-suave flex flex-col gap-2">
          {bloque.items.map((item, indice) => (
            <li key={indice} className="flex gap-3">
              <span className="bg-azul mt-3 size-1.5 shrink-0" aria-hidden="true" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      );

    case 'cita':
      return (
        <blockquote className="border-azul flex flex-col gap-2 border-l-4 pl-5">
          <p className="text-titulo-4 font-semibold">“{bloque.texto}”</p>
          {bloque.autor && <footer className="text-menor text-texto-suave">{bloque.autor}</footer>}
        </blockquote>
      );

    case 'destacado':
      return (
        <BloqueDestacado tono={bloque.tono ?? 'amarillo'} className="flex flex-col gap-2">
          {bloque.titulo && <p className="text-titulo-4 font-extrabold">{bloque.titulo}</p>}
          <p>{bloque.texto}</p>
        </BloqueDestacado>
      );

    case 'cifras':
      return (
        <dl className="grid gap-6 sm:grid-cols-3">
          {bloque.items.map((item) => (
            <div key={item.etiqueta} className="border-azul flex flex-col gap-1 border-t-4 pt-4">
              <dt className="text-menor text-texto-suave order-2 font-semibold">{item.etiqueta}</dt>
              <dd className="text-titulo-2 order-1 font-extrabold">{item.cifra}</dd>
            </div>
          ))}
        </dl>
      );
  }
}

export function BloquesContenido({
  contenido,
  className,
}: {
  contenido: unknown;
  className?: string;
}) {
  const bloques = leerBloques(contenido);
  if (bloques.length === 0) return null;

  return (
    <div className={cn('flex flex-col gap-6', className)}>
      {bloques.map((bloque, indice) => (
        <BloqueUnico key={indice} bloque={bloque} />
      ))}
    </div>
  );
}
