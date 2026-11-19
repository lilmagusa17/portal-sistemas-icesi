import type { MedioAdmin } from '@plataforma/types';
import { EncabezadoPanel } from '../../../../componentes/panel/encabezado';
import { FormularioNovedad } from '../../../../componentes/panel/formulario-novedad';
import { exigirPanel, listarPanel } from '../../../../lib/panel';

export default async function PaginaNuevaNovedad() {
  await exigirPanel();

  // La biblioteca se pide aqui y no dentro del formulario: el formulario es un
  // componente de cliente y no puede leer la API con la sesion.
  const medios = await listarPanel<MedioAdmin>('/medios', { limite: 100 });

  return (
    <>
      <EncabezadoPanel
        titulo="Nueva novedad"
        descripcion="Queda en borrador hasta que la publiques."
      />
      <FormularioNovedad bloques={[]} medios={medios.datos} />
    </>
  );
}
