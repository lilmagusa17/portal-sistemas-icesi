import type { NovedadAdmin } from '@plataforma/types';
import { ESTADOS_CONTENIDO, NOMBRE_ESTADO_CONTENIDO } from '@plataforma/types';
import Link from 'next/link';
import { cn, variantesBoton } from '@plataforma/ui';
import { AccionesEstado } from '../../../componentes/panel/acciones-estado';
import { EncabezadoPanel } from '../../../componentes/panel/encabezado';
import { Filtros } from '../../../componentes/panel/filtros';
import { InsigniaEstado, InsigniaVisibilidad } from '../../../componentes/panel/insignia-estado';
import { Celda, Fila, Tabla } from '../../../componentes/panel/tabla';
import { Paginador } from '../../../componentes/paginador';
import { fechaCorta } from '../../../lib/formato';
import { exigirPanel, listarPanel, numeroDePagina } from '../../../lib/panel';

/** Listado de novedades, borradores incluidos. */
export default async function PaginaNovedadesPanel({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string; buscar?: string; estado?: string }>;
}) {
  await exigirPanel();
  const { pagina, buscar, estado } = await searchParams;

  const listado = await listarPanel<NovedadAdmin>('/novedades/admin', {
    pagina: numeroDePagina(pagina),
    limite: 20,
    buscar,
    estado,
  });

  return (
    <>
      <EncabezadoPanel
        titulo="Novedades"
        descripcion="Noticias y comunicados del programa. Se crean en borrador y solo se ven en el sitio al publicarlas."
        acciones={
          <Link href="/admin/novedades/nueva" className={cn(variantesBoton())}>
            Nueva novedad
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
        <p className="text-texto-suave">No hay novedades que coincidan con el filtro.</p>
      ) : (
        <Tabla cabeceras={['Título', 'Estado', 'Última edición', 'Acciones']}>
          {listado.datos.map((novedad) => (
            <Fila key={novedad.id}>
              <Celda>
                <Link
                  href={`/admin/novedades/${novedad.id}`}
                  className="font-semibold underline-offset-4 hover:underline"
                >
                  {novedad.titulo}
                </Link>
                <p className="text-micro text-texto-tenue">{novedad.resumen}</p>
              </Celda>
              <Celda ancho="estrecha">
                <div className="flex flex-col items-start gap-1">
                  <InsigniaEstado estado={novedad.estado} />
                  <InsigniaVisibilidad visibilidad={novedad.visibilidad} />
                </div>
              </Celda>
              <Celda ancho="estrecha">{fechaCorta(novedad.actualizadoEn)}</Celda>
              <Celda ancho="estrecha">
                <AccionesEstado seccion="novedades" id={novedad.id} estado={novedad.estado} />
              </Celda>
            </Fila>
          ))}
        </Tabla>
      )}

      <Paginador base="/admin/novedades" meta={listado.meta} parametros={{ buscar, estado }} />
    </>
  );
}
