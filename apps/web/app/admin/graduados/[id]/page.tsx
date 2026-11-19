import type { GraduadoAdmin, MedioAdmin } from '@plataforma/types';
import { notFound } from 'next/navigation';
import { AccionesEstado } from '../../../../componentes/panel/acciones-estado';
import { EncabezadoPanel } from '../../../../componentes/panel/encabezado';
import { FormularioGraduado } from '../../../../componentes/panel/formulario-graduado';
import { InsigniaEstado } from '../../../../componentes/panel/insignia-estado';
import { exigirPanel, listarPanel, obtenerPanel } from '../../../../lib/panel';

export default async function PaginaEditarGraduado({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await exigirPanel();
  const { id } = await params;

  const [graduado, medios] = await Promise.all([
    obtenerPanel<GraduadoAdmin>(`/graduados/admin/${id}`),
    listarPanel<MedioAdmin>('/medios', { limite: 100 }),
  ]);

  if (!graduado) notFound();

  return (
    <>
      <EncabezadoPanel
        titulo="Editar perfil"
        descripcion="Los perfiles publicados aparecen en /graduados."
        acciones={<AccionesEstado seccion="graduados" id={graduado.id} estado={graduado.estado} />}
      />

      <div className="flex flex-wrap items-center gap-3">
        <InsigniaEstado estado={graduado.estado} />
      </div>

      <FormularioGraduado graduado={graduado} medios={medios.datos} />
    </>
  );
}
