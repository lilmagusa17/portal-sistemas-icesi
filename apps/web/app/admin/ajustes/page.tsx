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
 *
 * Los correos de los avisos vienen de otra ruta, `/configuracion/privados`,
 * que exige administrador: el listado abierto lo pide el sitio sin sesion en
 * cada pagina y ahi no pueden ir direcciones de personas. En esta pantalla se
 * juntan los dos, porque para quien administra es un solo formulario.
 */
export default async function PaginaAjustesPanel() {
  await exigirAdmin();

  const [publicos, privados] = await Promise.all([
    obtenerPanel<AjustesSitio>('/configuracion'),
    obtenerPanel<AjustesSitio>('/configuracion/privados'),
  ]);

  const ajustes: AjustesSitio = { ...(publicos ?? {}), ...(privados ?? {}) };

  return (
    <>
      <EncabezadoPanel
        titulo="Ajustes del sitio"
        descripcion="Datos de contacto, redes, ficha del programa y a quién le llegan los avisos de registro."
      />

      <Tarjeta>
        <TarjetaCuerpo>
          <FormularioAjustes ajustes={ajustes} />
        </TarjetaCuerpo>
      </Tarjeta>
    </>
  );
}
