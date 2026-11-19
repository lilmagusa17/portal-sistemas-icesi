import { EncabezadoPanel } from '../../../../componentes/panel/encabezado';
import { FormularioGaleria } from '../../../../componentes/panel/formulario-galeria';
import { exigirPanel } from '../../../../lib/panel';

export default async function PaginaNuevaGaleria() {
  await exigirPanel();

  return (
    <>
      <EncabezadoPanel
        titulo="Nueva galería"
        descripcion="Primero se crea la galería; después se le agregan archivos de la biblioteca."
      />
      <FormularioGaleria />
    </>
  );
}
