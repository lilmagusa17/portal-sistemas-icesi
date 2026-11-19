import type { EventoAdmin } from '@plataforma/types';
import { ESTADOS_CONTENIDO, NOMBRE_ESTADO_CONTENIDO, NOMBRE_MODALIDAD } from '@plataforma/types';
import Link from 'next/link';
import { cn, variantesBoton } from '@plataforma/ui';
import { AccionesEstado } from '../../../componentes/panel/acciones-estado';
import { EncabezadoPanel } from '../../../componentes/panel/encabezado';
import { Filtros } from '../../../componentes/panel/filtros';
import { InsigniaEstado, InsigniaVisibilidad } from '../../../componentes/panel/insignia-estado';
import { Celda, Fila, Tabla } from '../../../componentes/panel/tabla';
import { Paginador } from '../../../componentes/paginador';
import { franjaEvento } from '../../../lib/formato';
import { exigirPanel, listarPanel, numeroDePagina } from '../../../lib/panel';

/**
 * Listado de eventos del panel.
 *
 * Ordena por fecha de inicio descendente (lo que trae el listado de la API),
 * asi lo mas cercano queda arriba junto con lo que acaba de pasar, que es lo
 * que se revisa: cupos, registros y asistencia.
 */
export default async function PaginaEventosPanel({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string; buscar?: string; estado?: string }>;
}) {
  await exigirPanel();
  const { pagina, buscar, estado } = await searchParams;

  const listado = await listarPanel<EventoAdmin>('/eventos/admin', {
    pagina: numeroDePagina(pagina),
    limite: 20,
    buscar,
    estado,
  });

  return (
    <>
      <EncabezadoPanel
        titulo="Eventos"
        descripcion="Agenda del programa. Cada evento publicado acepta registros desde el sitio."
        acciones={
          <Link href="/admin/eventos/nuevo" className={cn(variantesBoton())}>
            Nuevo evento
          </Link>
        }
      />

      <Filtros
        buscar={buscar}
        estado={estado}
        placeholder="Buscar por título o lugar"
        opciones={ESTADOS_CONTENIDO.map((valor) => ({
          valor,
          etiqueta: NOMBRE_ESTADO_CONTENIDO[valor],
        }))}
      />

      {listado.datos.length === 0 ? (
        <p className="text-texto-suave">No hay eventos que coincidan con el filtro.</p>
      ) : (
        <Tabla cabeceras={['Evento', 'Cuándo', 'Registros', 'Estado', 'Acciones']}>
          {listado.datos.map((evento) => (
            <Fila key={evento.id}>
              <Celda>
                <Link
                  href={`/admin/eventos/${evento.id}`}
                  className="font-semibold underline-offset-4 hover:underline"
                >
                  {evento.titulo}
                </Link>
                <p className="text-micro text-texto-tenue">
                  {NOMBRE_MODALIDAD[evento.modalidad]}
                  {evento.lugar ? ` · ${evento.lugar}` : ''}
                </p>
              </Celda>
              <Celda>{franjaEvento(evento.inicioEn, evento.finEn)}</Celda>
              <Celda ancho="estrecha">
                {evento._count?.registros ?? 0}
                {evento.cupo ? ` / ${evento.cupo}` : ''}
              </Celda>
              <Celda ancho="estrecha">
                <div className="flex flex-col items-start gap-1">
                  <InsigniaEstado estado={evento.estado} />
                  <InsigniaVisibilidad visibilidad={evento.visibilidad} />
                </div>
              </Celda>
              <Celda ancho="estrecha">
                <AccionesEstado seccion="eventos" id={evento.id} estado={evento.estado} />
              </Celda>
            </Fila>
          ))}
        </Tabla>
      )}

      <Paginador base="/admin/eventos" meta={listado.meta} parametros={{ buscar, estado }} />
    </>
  );
}
