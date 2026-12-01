import type { Metadata } from 'next';
import { Contenedor, Seccion } from '@plataforma/ui';
import { CabeceraPagina } from '../../../componentes/cabecera-pagina';
import { EstadoVacio } from '../../../componentes/estado-vacio';
import { Paginador } from '../../../componentes/paginador';
import { TarjetaNovedad } from '../../../componentes/tarjeta-novedad';
import { novedadesPublicadas } from '../../../lib/contenido';

export const metadata: Metadata = {
  title: 'Novedades',
  description:
    'Noticias, logros y anuncios del programa de Ingeniería de Sistemas de la Universidad Icesi.',
};

const POR_PAGINA = 9;

/**
 * Listado de novedades.
 *
 * La pagina se lee de `searchParams` para que cada pagina del listado tenga su
 * propia direccion: asi se puede compartir y los buscadores la indexan.
 */
export default async function PaginaNovedades({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string }>;
}) {
  const { pagina } = await searchParams;
  const numero = Math.max(1, Number(pagina) || 1);
  const novedades = await novedadesPublicadas(POR_PAGINA, numero);

  return (
    <>
      <CabeceraPagina
        antetitulo="Novedades"
        titulo="Lo que pasa en el programa"
        descripcion="Anuncios, logros de estudiantes y profesores, y noticias del programa."
        migas={[{ href: '/novedades', etiqueta: 'Novedades' }]}
      />

      <Seccion>
        <Contenedor className="flex flex-col gap-10">
          {novedades.datos.length === 0 ? (
            <EstadoVacio
              titulo="Aún no hay novedades publicadas"
              descripcion="Las noticias del programa se publican desde el panel de administración y aparecen aquí al instante."
            />
          ) : (
            <>
              {/* Las tarjetas son h3: este h2 evita el salto de nivel desde el h1. */}
              <h2 className="sr-only">Novedades publicadas</h2>
              <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {/*
                  Solo la primera tarjeta se precarga, igual que en la portada.
                  En una columna, que es como se ve en un telefono, las otras
                  dos quedan fuera de pantalla: precargarlas gasta ancho de
                  banda en imagenes que nadie ha mirado todavia.
                */}
                {novedades.datos.map((novedad, indice) => (
                  <li key={novedad.id}>
                    <TarjetaNovedad novedad={novedad} prioridad={indice === 0} />
                  </li>
                ))}
              </ul>
              <Paginador base="/novedades" meta={novedades.meta} />
            </>
          )}
        </Contenedor>
      </Seccion>
    </>
  );
}
