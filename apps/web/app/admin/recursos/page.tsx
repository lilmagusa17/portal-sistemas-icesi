import { Alerta, Tarjeta, TarjetaCuerpo } from '@plataforma/ui';
import { EncabezadoPanel } from '../../../componentes/panel/encabezado';
import { EditorRecursos } from '../../../componentes/panel/editor-recursos';
import { ajustes } from '../../../lib/contenido';
import { exigirAdmin } from '../../../lib/panel';

/**
 * Enlaces del portal del estudiante.
 *
 * Pantalla propia y no una seccion mas de Ajustes porque es una lista que crece
 * y se reordena, no un puñado de campos fijos.
 */
export const dynamic = 'force-dynamic';

export default async function PaginaRecursos() {
  await exigirAdmin();
  const configuracion = await ajustes();

  return (
    <>
      <EncabezadoPanel
        titulo="Recursos del estudiante"
        descripcion="Los enlaces que ve un estudiante en su portal, en este orden."
      />

      <Alerta tono="informacion" titulo="Son direcciones públicas">
        El portal solo reúne los enlaces; no guarda nada detrás de ellos. Cada servicio pide su
        propio ingreso, así que aquí no van direcciones que sirvan de atajo a datos privados.
      </Alerta>

      <Tarjeta>
        <TarjetaCuerpo className="gap-5">
          <EditorRecursos inicial={configuracion.recursos ?? []} />
        </TarjetaCuerpo>
      </Tarjeta>
    </>
  );
}
