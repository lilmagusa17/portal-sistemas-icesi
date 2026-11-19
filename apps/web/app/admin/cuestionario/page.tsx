import type { FormularioPanel, PasoFormulario } from '@plataforma/types';
import Link from 'next/link';
import { Alerta, Insignia, Tarjeta, TarjetaCuerpo } from '@plataforma/ui';
import {
  EditorCuestionario,
  FormularioConvocatoria,
} from '../../../componentes/panel/editor-cuestionario';
import { EncabezadoPanel } from '../../../componentes/panel/encabezado';
import { fechaCorta } from '../../../lib/formato';
import { exigirAdmin, obtenerPanel } from '../../../lib/panel';

/**
 * Cuestionario de inscripcion y estado de la convocatoria.
 *
 * Las preguntas viven en la base, versionadas, no en el codigo: cambiarlas no
 * necesita un despliegue. Publicar crea una version nueva y deja intactas las
 * inscripciones ya enviadas.
 */

/** Paso de arranque cuando todavia no hay cuestionario publicado. */
const PASO_INICIAL: PasoFormulario[] = [
  {
    id: 'datos',
    titulo: 'Tus datos',
    campos: [
      { id: 'nombre', etiqueta: 'Nombre', tipo: 'texto', obligatorio: true },
      { id: 'email', etiqueta: 'Correo', tipo: 'email', obligatorio: true },
    ],
  },
];

export default async function PaginaCuestionario() {
  await exigirAdmin();

  const panel = await obtenerPanel<FormularioPanel>('/inscripciones/admin/formulario');

  if (!panel) {
    return (
      <>
        <EncabezadoPanel titulo="Cuestionario" />
        <Alerta tono="atencion" titulo="No pudimos leer el cuestionario">
          Intenta recargar. Si sigue igual, revisa que la API esté arriba.
        </Alerta>
      </>
    );
  }

  const esquema = panel.formulario?.esquema as { pasos?: PasoFormulario[] } | null;
  const pasos = esquema?.pasos?.length ? esquema.pasos : PASO_INICIAL;

  return (
    <>
      <EncabezadoPanel
        titulo="Cuestionario de inscripción"
        descripcion="Las preguntas que responde un aspirante en el sitio y el estado de la convocatoria."
      />

      <div className="flex flex-wrap items-center gap-3">
        {panel.formulario ? (
          <>
            <Insignia tono="azul">Versión {panel.formulario.version} vigente</Insignia>
            <Insignia>
              {panel.versiones} {panel.versiones === 1 ? 'versión' : 'versiones'} en total
            </Insignia>
            <Insignia>Editado el {fechaCorta(panel.formulario.actualizadoEn)}</Insignia>
          </>
        ) : (
          <Insignia tono="naranja">Sin cuestionario publicado</Insignia>
        )}
        <Link
          href="/inscripcion"
          className="text-menor text-azul font-semibold underline underline-offset-4"
        >
          Ver el formulario en el sitio
        </Link>
      </div>

      <Tarjeta>
        <TarjetaCuerpo className="gap-5">
          <h2 className="text-titulo-4 font-bold">Convocatoria</h2>
          <FormularioConvocatoria
            convocatoria={panel.convocatoria}
            abierta={panel.abierta}
            mensajeCierre={panel.mensajeCierre}
          />
        </TarjetaCuerpo>
      </Tarjeta>

      <section className="flex flex-col gap-4">
        <h2 className="text-titulo-3 font-extrabold">Preguntas</h2>
        <EditorCuestionario
          titulo={panel.formulario?.titulo ?? 'Cuestionario de inscripción'}
          descripcion={panel.formulario?.descripcion ?? null}
          pasos={pasos}
          version={panel.formulario?.version ?? null}
        />
      </section>
    </>
  );
}
