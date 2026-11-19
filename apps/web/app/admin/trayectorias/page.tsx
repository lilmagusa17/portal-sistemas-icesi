import type { TrayectoriaAdmin } from '@plataforma/types';
import {
  ESTADOS_CONTENIDO,
  NOMBRE_ESTADO_CONTENIDO,
  NOMBRE_TIPO_TRAYECTORIA,
} from '@plataforma/types';
import Link from 'next/link';
import { cn, variantesBoton } from '@plataforma/ui';
import { AccionesEstado } from '../../../componentes/panel/acciones-estado';
import { EncabezadoPanel } from '../../../componentes/panel/encabezado';
import { Filtros } from '../../../componentes/panel/filtros';
import { InsigniaEstado } from '../../../componentes/panel/insignia-estado';
import { Celda, Fila, Tabla } from '../../../componentes/panel/tabla';
import { Paginador } from '../../../componentes/paginador';
import { exigirPanel, listarPanel, numeroDePagina } from '../../../lib/panel';

export default async function PaginaTrayectoriasPanel({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string; buscar?: string; estado?: string }>;
}) {
  await exigirPanel();
  const { pagina, buscar, estado } = await searchParams;

  const listado = await listarPanel<TrayectoriaAdmin>('/trayectorias/admin', {
    pagina: numeroDePagina(pagina),
    limite: 20,
    buscar,
    estado,
  });

  return (
    <>
      <EncabezadoPanel
        titulo="Trayectorias"
        descripcion="Rutas certificables, trayectorias optativas y profundizaciones que se muestran en la página del programa."
        acciones={
          <Link href="/admin/trayectorias/nueva" className={cn(variantesBoton())}>
            Nueva trayectoria
          </Link>
        }
      />

      <Filtros
        buscar={buscar}
        estado={estado}
        placeholder="Buscar por nombre"
        opciones={ESTADOS_CONTENIDO.map((valor) => ({
          valor,
          etiqueta: NOMBRE_ESTADO_CONTENIDO[valor],
        }))}
      />

      {listado.datos.length === 0 ? (
        <p className="text-texto-suave">No hay trayectorias que coincidan con el filtro.</p>
      ) : (
        <Tabla cabeceras={['Trayectoria', 'Tipo', 'Orden', 'Estado', 'Acciones']}>
          {listado.datos.map((trayectoria) => (
            <Fila key={trayectoria.id}>
              <Celda>
                <Link
                  href={`/admin/trayectorias/${trayectoria.id}`}
                  className="font-semibold underline-offset-4 hover:underline"
                >
                  {trayectoria.nombre}
                </Link>
                {trayectoria.certificacion && (
                  <p className="text-micro text-texto-tenue">{trayectoria.certificacion}</p>
                )}
              </Celda>
              <Celda ancho="estrecha">{NOMBRE_TIPO_TRAYECTORIA[trayectoria.tipo]}</Celda>
              <Celda ancho="estrecha">{trayectoria.orden}</Celda>
              <Celda ancho="estrecha">
                <InsigniaEstado estado={trayectoria.estado} />
              </Celda>
              <Celda ancho="estrecha">
                <AccionesEstado
                  seccion="trayectorias"
                  id={trayectoria.id}
                  estado={trayectoria.estado}
                />
              </Celda>
            </Fila>
          ))}
        </Tabla>
      )}

      <Paginador base="/admin/trayectorias" meta={listado.meta} parametros={{ buscar, estado }} />
    </>
  );
}
