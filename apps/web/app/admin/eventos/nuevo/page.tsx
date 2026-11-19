import type { MedioAdmin } from '@plataforma/types';
import { EncabezadoPanel } from '../../../../componentes/panel/encabezado';
import { FormularioEvento } from '../../../../componentes/panel/formulario-evento';
import { exigirPanel, listarPanel } from '../../../../lib/panel';

export default async function PaginaNuevoEvento() {
  await exigirPanel();
  const medios = await listarPanel<MedioAdmin>('/medios', { limite: 100 });

  return (
    <>
      <EncabezadoPanel
        titulo="Nuevo evento"
        descripcion="Queda en borrador: no aparece en la agenda ni acepta registros hasta que lo publiques."
      />
      <FormularioEvento bloques={[]} medios={medios.datos} />
    </>
  );
}
