import type { Metadata } from 'next';
import { Contenedor, IconoImagen, Seccion } from '@plataforma/ui';
import { CabeceraPagina } from '../../../componentes/cabecera-pagina';
import { EstadoVacio } from '../../../componentes/estado-vacio';
import { TarjetaGaleria } from '../../../componentes/tarjeta-galeria';
import { galerias } from '../../../lib/contenido';

export const metadata: Metadata = {
  title: 'Galería',
  description:
    'Fotos y videos del programa de Ingeniería de Sistemas: laboratorios, proyectos de estudiantes y actividades.',
};

export default async function PaginaGaleria() {
  const albumes = await galerias(24);

  return (
    <>
      <CabeceraPagina
        antetitulo="Galería"
        titulo="El programa en imágenes"
        descripcion="Laboratorios, proyectos de estudiantes, salidas y eventos. Las imágenes de esta fase son provisionales."
        migas={[{ href: '/galeria', etiqueta: 'Galería' }]}
      />

      <Seccion>
        <Contenedor>
          {albumes.datos.length === 0 ? (
            <EstadoVacio
              icono={<IconoImagen className="size-8" />}
              titulo="La galería está en construcción"
              descripcion="Las fotos y videos se cargarán cuando el programa los entregue."
            />
          ) : (
            <>
              {/* Las tarjetas son h3: este h2 evita el salto de nivel desde el h1. */}
              <h2 className="sr-only">Galerías publicadas</h2>
              <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {albumes.datos.map((album) => (
                  <li key={album.id}>
                    <TarjetaGaleria galeria={album} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </Contenedor>
      </Seccion>
    </>
  );
}
