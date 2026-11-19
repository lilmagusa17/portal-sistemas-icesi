import type { MedioAdmin, TrayectoriaAdmin } from '@plataforma/types';
import { notFound } from 'next/navigation';
import { AccionesEstado } from '../../../../componentes/panel/acciones-estado';
import { EncabezadoPanel } from '../../../../componentes/panel/encabezado';
import { FormularioTrayectoria } from '../../../../componentes/panel/formulario-trayectoria';
import { InsigniaEstado } from '../../../../componentes/panel/insignia-estado';
import { exigirPanel, listarPanel, obtenerPanel } from '../../../../lib/panel';

export default async function PaginaEditarTrayectoria({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await exigirPanel();
  const { id } = await params;

  const [trayectoria, medios] = await Promise.all([
    obtenerPanel<TrayectoriaAdmin>(`/trayectorias/admin/${id}`),
    listarPanel<MedioAdmin>('/medios', { limite: 100 }),
  ]);

  if (!trayectoria) notFound();

  return (
    <>
      <EncabezadoPanel
        titulo="Editar trayectoria"
        descripcion="Las trayectorias publicadas se muestran agrupadas por tipo en /programa."
        acciones={
          <AccionesEstado seccion="trayectorias" id={trayectoria.id} estado={trayectoria.estado} />
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <InsigniaEstado estado={trayectoria.estado} />
      </div>

      <FormularioTrayectoria trayectoria={trayectoria} medios={medios.datos} />
    </>
  );
}
