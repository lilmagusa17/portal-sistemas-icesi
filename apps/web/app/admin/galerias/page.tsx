import type { GaleriaAdmin } from '@plataforma/types';
import { ESTADOS_CONTENIDO, NOMBRE_ESTADO_CONTENIDO } from '@plataforma/types';
import Link from 'next/link';
import { cn, variantesBoton } from '@plataforma/ui';
import { AccionesEstado } from '../../../componentes/panel/acciones-estado';
import { EncabezadoPanel } from '../../../componentes/panel/encabezado';
import { Filtros } from '../../../componentes/panel/filtros';
import { InsigniaEstado } from '../../../componentes/panel/insignia-estado';
import { Celda, Fila, Tabla } from '../../../componentes/panel/tabla';
import { Paginador } from '../../../componentes/paginador';
import { exigirPanel, listarPanel, numeroDePagina } from '../../../lib/panel';

export default async function PaginaGaleriasPanel({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string; buscar?: string; estado?: string }>;
}) {
  await exigirPanel();
  const { pagina, buscar, estado } = await searchParams;

  const listado = await listarPanel<GaleriaAdmin>('/galerias/admin', {
    pagina: numeroDePagina(pagina),
    limite: 20,
    buscar,
    estado,
  });

  return (
    <>
      <EncabezadoPanel
        titulo="Galerías"
        descripcion="Series de fotos y videos del programa. Los archivos salen de la biblioteca."
        acciones={
          <Link href="/admin/galerias/nueva" className={cn(variantesBoton())}>
            Nueva galería
          </Link>
        }
      />

      <Filtros
        buscar={buscar}
        estado={estado}
        opciones={ESTADOS_CONTENIDO.map((valor) => ({
          valor,
          etiqueta: NOMBRE_ESTADO_CONTENIDO[valor],
        }))}
      />

      {listado.datos.length === 0 ? (
        <p className="text-texto-suave">No hay galerías que coincidan con el filtro.</p>
      ) : (
        <Tabla cabeceras={['Galería', 'Archivos', 'Orden', 'Estado', 'Acciones']}>
          {listado.datos.map((galeria) => (
            <Fila key={galeria.id}>
              <Celda>
                <Link
                  href={`/admin/galerias/${galeria.id}`}
                  className="font-semibold underline-offset-4 hover:underline"
                >
                  {galeria.titulo}
                </Link>
                {galeria.descripcion && (
                  <p className="text-micro text-texto-tenue">{galeria.descripcion}</p>
                )}
              </Celda>
              <Celda ancho="estrecha">{galeria._count?.items ?? 0}</Celda>
              <Celda ancho="estrecha">{galeria.orden}</Celda>
              <Celda ancho="estrecha">
                <InsigniaEstado estado={galeria.estado} />
              </Celda>
              <Celda ancho="estrecha">
                <AccionesEstado seccion="galerias" id={galeria.id} estado={galeria.estado} />
              </Celda>
            </Fila>
          ))}
        </Tabla>
      )}

      <Paginador base="/admin/galerias" meta={listado.meta} parametros={{ buscar, estado }} />
    </>
  );
}
