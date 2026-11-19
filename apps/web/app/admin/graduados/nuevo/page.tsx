import type { MedioAdmin } from '@plataforma/types';
import { EncabezadoPanel } from '../../../../componentes/panel/encabezado';
import { FormularioGraduado } from '../../../../componentes/panel/formulario-graduado';
import { exigirPanel, listarPanel } from '../../../../lib/panel';

export default async function PaginaNuevoGraduado() {
  await exigirPanel();
  const medios = await listarPanel<MedioAdmin>('/medios', { limite: 100 });

  return (
    <>
      <EncabezadoPanel
        titulo="Nuevo perfil de graduado"
        descripcion="Queda en borrador hasta que lo publiques."
      />
      <FormularioGraduado medios={medios.datos} />
    </>
  );
}
