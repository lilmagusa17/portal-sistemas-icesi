'use client';

import type { EstadoInscripcion } from '@plataforma/types';
import { ESTADOS_INSCRIPCION, NOMBRE_ESTADO_INSCRIPCION } from '@plataforma/types';
import { useActionState } from 'react';
import { AreaTexto, Boton } from '@plataforma/ui';
import { guardarInscripcion } from '../../acciones/panel';
import { ESTADO_INICIAL_PANEL } from '../../acciones/estados';
import { MensajesPanel } from './mensajes';
import { Selector } from './selector';

/**
 * Revision de una inscripcion por parte de admisiones.
 *
 * El estado es lo que ve el aspirante en su portal, con su propia explicacion
 * (`DETALLE_ESTADO_INSCRIPCION`). Las notas internas no: son para el equipo y
 * nunca se exponen en ningun endpoint publico. El aviso esta a la vista para
 * que nadie lo descubra por accidente.
 */
export function RevisionInscripcion({
  id,
  estadoActual,
  notas,
}: {
  id: string;
  estadoActual: EstadoInscripcion;
  notas: string | null;
}) {
  const [estado, accion, enviando] = useActionState(guardarInscripcion, ESTADO_INICIAL_PANEL);

  return (
    <form action={accion} className="flex flex-col gap-5">
      <input type="hidden" name="id" value={id} />

      <MensajesPanel estado={estado} />

      <Selector
        etiqueta="Estado"
        name="estado"
        valorInicial={estadoActual}
        ayuda="Es lo que el aspirante ve en su portal."
        opciones={ESTADOS_INSCRIPCION.map((valor) => ({
          valor,
          etiqueta: NOMBRE_ESTADO_INSCRIPCION[valor],
        }))}
      />

      <AreaTexto
        etiqueta="Notas internas"
        name="notasInternas"
        maxLength={2000}
        rows={5}
        ayuda="Solo las ve el equipo del programa. El aspirante no las ve nunca."
        defaultValue={notas ?? ''}
      />

      <Boton type="submit" disabled={enviando}>
        {enviando ? 'Guardando…' : 'Guardar revisión'}
      </Boton>
    </form>
  );
}
