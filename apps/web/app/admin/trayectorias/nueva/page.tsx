import type { MedioAdmin } from '@plataforma/types';
import { EncabezadoPanel } from '../../../../componentes/panel/encabezado';
import { FormularioTrayectoria } from '../../../../componentes/panel/formulario-trayectoria';
import { exigirPanel, listarPanel } from '../../../../lib/panel';

export default async function PaginaNuevaTrayectoria() {
  await exigirPanel();
  const medios = await listarPanel<MedioAdmin>('/medios', { limite: 100 });

  return (
    <>
      <EncabezadoPanel
        titulo="Nueva trayectoria"
        descripcion="Queda en borrador hasta que la publiques."
      />
      <FormularioTrayectoria medios={medios.datos} />
    </>
  );
}
