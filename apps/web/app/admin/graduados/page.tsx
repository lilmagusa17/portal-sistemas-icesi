import type { GraduadoAdmin } from '@plataforma/types';
import { ESTADOS_CONTENIDO, NOMBRE_ESTADO_CONTENIDO } from '@plataforma/types';
import Link from 'next/link';
import { Insignia, cn, variantesBoton } from '@plataforma/ui';
import { AccionesEstado } from '../../../componentes/panel/acciones-estado';
import { EncabezadoPanel } from '../../../componentes/panel/encabezado';
import { Filtros } from '../../../componentes/panel/filtros';
import { InsigniaEstado } from '../../../componentes/panel/insignia-estado';
import { Celda, Fila, Tabla } from '../../../componentes/panel/tabla';
import { Paginador } from '../../../componentes/paginador';
import { exigirPanel, listarPanel, numeroDePagina } from '../../../lib/panel';

export default async function PaginaGraduadosPanel({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string; buscar?: string; estado?: string }>;
}) {
  await exigirPanel();
  const { pagina, buscar, estado } = await searchParams;

  const listado = await listarPanel<GraduadoAdmin>('/graduados/admin', {
    pagina: numeroDePagina(pagina),
    limite: 20,
    buscar,
    estado,
  });

  return (
    <>
      <EncabezadoPanel
        titulo="Graduados"
        descripcion="Perfiles de egresados. Los marcados como destacados son los que salen en la portada."
        acciones={
          <Link href="/admin/graduados/nuevo" className={cn(variantesBoton())}>
            Nuevo perfil
          </Link>
        }
      />

      <Filtros
        buscar={buscar}
        estado={estado}
        placeholder="Buscar por nombre o empresa"
        opciones={ESTADOS_CONTENIDO.map((valor) => ({
          valor,
          etiqueta: NOMBRE_ESTADO_CONTENIDO[valor],
        }))}
      />

      {listado.datos.length === 0 ? (
        <p className="text-texto-suave">No hay perfiles que coincidan con el filtro.</p>
      ) : (
        <Tabla cabeceras={['Persona', 'Dónde trabaja', 'Orden', 'Estado', 'Acciones']}>
          {listado.datos.map((graduado) => (
            <Fila key={graduado.id}>
              <Celda>
                <Link
                  href={`/admin/graduados/${graduado.id}`}
                  className="font-semibold underline-offset-4 hover:underline"
                >
                  {graduado.nombre}
                </Link>
                {graduado.destacado && (
                  <div className="pt-1">
                    <Insignia tono="morado">Destacado</Insignia>
                  </div>
                )}
              </Celda>
              <Celda>
                {graduado.cargo} · {graduado.empresa}
                {graduado.pais ? ` (${graduado.pais})` : ''}
              </Celda>
              <Celda ancho="estrecha">{graduado.orden}</Celda>
              <Celda ancho="estrecha">
                <InsigniaEstado estado={graduado.estado} />
              </Celda>
              <Celda ancho="estrecha">
                <AccionesEstado seccion="graduados" id={graduado.id} estado={graduado.estado} />
              </Celda>
            </Fila>
          ))}
        </Tabla>
      )}

      <Paginador base="/admin/graduados" meta={listado.meta} parametros={{ buscar, estado }} />
    </>
  );
}
