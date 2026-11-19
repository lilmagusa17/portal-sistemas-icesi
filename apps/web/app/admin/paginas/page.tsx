import type { PaginaAdmin } from '@plataforma/types';
import { ESTADOS_CONTENIDO, NOMBRE_ESTADO_CONTENIDO } from '@plataforma/types';
import Link from 'next/link';
import { cn, variantesBoton } from '@plataforma/ui';
import { AccionesEstado } from '../../../componentes/panel/acciones-estado';
import { EncabezadoPanel } from '../../../componentes/panel/encabezado';
import { Filtros } from '../../../componentes/panel/filtros';
import { InsigniaEstado } from '../../../componentes/panel/insignia-estado';
import { Celda, Fila, Tabla } from '../../../componentes/panel/tabla';
import { Paginador } from '../../../componentes/paginador';
import { fechaCorta } from '../../../lib/formato';
import { exigirPanel, listarPanel, numeroDePagina } from '../../../lib/panel';

/**
 * Paginas fijas del sitio.
 *
 * Son el cuerpo editable de direcciones que existen en el codigo: `/programa`
 * lee la pagina con slug `programa`. Si la pagina no existe o no esta
 * publicada, la ruta del sitio sigue funcionando con su texto por defecto, asi
 * que despublicar una pagina no tumba nada.
 */
export default async function PaginaPaginasPanel({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string; buscar?: string; estado?: string }>;
}) {
  await exigirPanel();
  const { pagina, buscar, estado } = await searchParams;

  const listado = await listarPanel<PaginaAdmin>('/paginas/admin', {
    pagina: numeroDePagina(pagina),
    limite: 20,
    buscar,
    estado,
  });

  return (
    <>
      <EncabezadoPanel
        titulo="Páginas"
        descripcion="Texto de las páginas fijas del sitio, como la del programa."
        acciones={
          <Link href="/admin/paginas/nueva" className={cn(variantesBoton())}>
            Nueva página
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
        <p className="text-texto-suave">No hay páginas que coincidan con el filtro.</p>
      ) : (
        <Tabla cabeceras={['Página', 'Dirección', 'Estado', 'Última edición', 'Acciones']}>
          {listado.datos.map((paginaFila) => (
            <Fila key={paginaFila.id}>
              <Celda>
                <Link
                  href={`/admin/paginas/${paginaFila.id}`}
                  className="font-semibold underline-offset-4 hover:underline"
                >
                  {paginaFila.titulo}
                </Link>
              </Celda>
              <Celda ancho="estrecha">
                <code className="text-micro">/{paginaFila.slug}</code>
              </Celda>
              <Celda ancho="estrecha">
                <InsigniaEstado estado={paginaFila.estado} />
              </Celda>
              <Celda ancho="estrecha">{fechaCorta(paginaFila.actualizadoEn)}</Celda>
              <Celda ancho="estrecha">
                <AccionesEstado seccion="paginas" id={paginaFila.id} estado={paginaFila.estado} />
              </Celda>
            </Fila>
          ))}
        </Tabla>
      )}

      <Paginador base="/admin/paginas" meta={listado.meta} parametros={{ buscar, estado }} />
    </>
  );
}
