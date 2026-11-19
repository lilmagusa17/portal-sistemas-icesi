import type { AjustesSitio } from '@plataforma/types';
import { Tarjeta, TarjetaCuerpo } from '@plataforma/ui';
import { EncabezadoPanel } from '../../../componentes/panel/encabezado';
import { FormularioAjustes } from '../../../componentes/panel/formulario-ajustes';
import { exigirAdmin, obtenerPanel } from '../../../lib/panel';

/**
 * Ajustes del sitio.
 *
 * Lo que se guarda aqui lo lee el pie de pagina y la pagina del programa. Son
 * claves de configuracion sueltas (`contacto`, `redes`, `programa`), asi que
 * nada se rompe si falta un valor: cada bloque del sitio cae en su texto por
 * defecto.
 */
export default async function PaginaAjustesPanel() {
  await exigirAdmin();

  const ajustes = (await obtenerPanel<AjustesSitio>('/configuracion')) ?? {};

  return (
    <>
      <EncabezadoPanel
        titulo="Ajustes del sitio"
        descripcion="Datos de contacto, redes y ficha del programa. Se usan en el pie de página y en la página del programa."
      />

      <Tarjeta>
        <TarjetaCuerpo>
          <FormularioAjustes ajustes={ajustes} />
        </TarjetaCuerpo>
      </Tarjeta>
    </>
  );
}
