import { EncabezadoPanel } from '../../../../componentes/panel/encabezado';
import { FormularioPagina } from '../../../../componentes/panel/formulario-pagina';
import { exigirPanel } from '../../../../lib/panel';

export default async function PaginaNuevaPagina() {
  await exigirPanel();

  return (
    <>
      <EncabezadoPanel
        titulo="Nueva página"
        descripcion="Para que el sitio la muestre, su dirección (slug) tiene que coincidir con la que lee la ruta correspondiente."
      />
      <FormularioPagina bloques={[]} />
    </>
  );
}
