'use client';

import type { Bloque, EventoAdmin, MedioAdmin } from '@plataforma/types';
import { useActionState } from 'react';
import { AreaTexto, Boton, Campo } from '@plataforma/ui';
import { guardarEvento } from '../../acciones/panel';
import { ESTADO_INICIAL_PANEL } from '../../acciones/estados';
import { paraEntradaFechaHora } from '../../lib/formato';
import { EditorBloques } from './editor-bloques';
import { MensajesPanel } from './mensajes';
import { Selector, SelectorMedio } from './selector';

/**
 * Alta y edicion de un evento.
 *
 * Las fechas se escriben en hora de Cali con `datetime-local`. El control no
 * manda zona, asi que la accion le pega el desfase de Colombia antes de llamar
 * a la API: sin eso, un servidor en UTC guardaria el evento cinco horas corrido.
 */
export function FormularioEvento({
  evento,
  bloques,
  medios,
}: {
  evento?: EventoAdmin;
  bloques: Bloque[];
  medios: MedioAdmin[];
}) {
  const [estado, accion, enviando] = useActionState(guardarEvento, ESTADO_INICIAL_PANEL);

  return (
    <form action={accion} className="flex flex-col gap-6">
      {evento && <input type="hidden" name="id" value={evento.id} />}

      <MensajesPanel estado={estado} />

      <Campo
        etiqueta="Título"
        name="titulo"
        required
        minLength={3}
        maxLength={160}
        defaultValue={evento?.titulo ?? ''}
      />

      <AreaTexto
        etiqueta="Resumen"
        name="resumen"
        maxLength={400}
        rows={3}
        ayuda="Una o dos frases para la agenda."
        defaultValue={evento?.resumen ?? ''}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <Campo
          etiqueta="Inicio"
          name="inicioEn"
          type="datetime-local"
          required
          ayuda="Hora de Cali."
          defaultValue={paraEntradaFechaHora(evento?.inicioEn)}
        />
        <Campo
          etiqueta="Cierre"
          name="finEn"
          type="datetime-local"
          ayuda="Opcional. Si se deja vacío solo se muestra la hora de inicio."
          defaultValue={paraEntradaFechaHora(evento?.finEn)}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Campo
          etiqueta="Lugar"
          name="lugar"
          maxLength={200}
          defaultValue={evento?.lugar ?? ''}
          placeholder="Auditorio Varela, Universidad Icesi"
        />
        <Selector
          etiqueta="Modalidad"
          name="modalidad"
          valorInicial={evento?.modalidad ?? 'PRESENCIAL'}
          opciones={[
            { valor: 'PRESENCIAL', etiqueta: 'Presencial' },
            { valor: 'VIRTUAL', etiqueta: 'Virtual' },
            { valor: 'HIBRIDA', etiqueta: 'Híbrida' },
          ]}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Campo
          etiqueta="Cupo"
          name="cupo"
          type="number"
          min={1}
          ayuda="Vacío significa sin límite. Al llenarse, el sitio deja de aceptar registros."
          defaultValue={evento?.cupo ?? ''}
        />
        <Campo
          etiqueta="Enlace externo"
          name="enlaceExterno"
          type="url"
          maxLength={400}
          ayuda="Para transmisiones o inscripciones que vivan fuera del sitio."
          defaultValue={evento?.enlaceExterno ?? ''}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <SelectorMedio medios={medios} valorInicial={evento?.portadaId} />
        <Selector
          etiqueta="Visibilidad"
          name="visibilidad"
          valorInicial={evento?.visibilidad ?? 'PUBLICA'}
          opciones={[
            { valor: 'PUBLICA', etiqueta: 'Pública' },
            { valor: 'INTERNA', etiqueta: 'Interna' },
          ]}
        />
      </div>

      <EditorBloques inicial={bloques} etiqueta="Descripción del evento" />

      <div className="border-borde flex flex-wrap items-center gap-3 border-t pt-5">
        <Boton type="submit" disabled={enviando}>
          {enviando ? 'Guardando…' : evento ? 'Guardar cambios' : 'Crear evento'}
        </Boton>
        {!evento && (
          <p className="text-menor text-texto-suave">
            Se crea como borrador: no aparece en la agenda hasta que lo publiques.
          </p>
        )}
      </div>
    </form>
  );
}
