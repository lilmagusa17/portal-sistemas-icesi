'use client';

import type { Bloque, MedioAdmin, NovedadAdmin } from '@plataforma/types';
import { useActionState } from 'react';
import { AreaTexto, Boton, Campo } from '@plataforma/ui';
import { guardarNovedad } from '../../acciones/panel';
import { ESTADO_INICIAL_PANEL } from '../../acciones/estados';
import { EditorBloques } from './editor-bloques';
import { MensajesPanel } from './mensajes';
import { Selector, SelectorMedio } from './selector';

/**
 * Alta y edicion de una novedad.
 *
 * El mismo formulario sirve para crear y para editar: la diferencia es el `id`
 * oculto, que la accion usa para decidir entre `POST` y `PATCH`. Dos
 * formularios casi iguales se habrian separado el dia que alguien corrigiera
 * uno y olvidara el otro.
 *
 * El estado (borrador o publicado) no se edita aqui: tiene su propio endpoint y
 * sus botones en el listado y en la cabecera de la pantalla. Guardar un texto y
 * publicarlo son dos decisiones distintas.
 *
 * Cada campo lleva `key={intento}`: cuando el guardado falla, la accion
 * devuelve lo enviado y la `key` nueva remonta el campo para que lo pinte. Un
 * campo sin controlar ignora un `defaultValue` nuevo una vez montado, asi que
 * sin remontarlo se quedaria vacio. La `key` va campo por campo y no en el
 * `<form>` a proposito: el editor de bloques guarda el cuerpo en su propio
 * estado y remontarlo seria borrar justo lo que se quiere salvar.
 */
export function FormularioNovedad({
  novedad,
  bloques,
  medios,
}: {
  novedad?: NovedadAdmin;
  bloques: Bloque[];
  medios: MedioAdmin[];
}) {
  const [estado, accion, enviando] = useActionState(guardarNovedad, ESTADO_INICIAL_PANEL);
  const intento = estado.intento ?? 0;

  return (
    <form action={accion} className="flex flex-col gap-6">
      {novedad && <input type="hidden" name="id" value={novedad.id} />}

      <MensajesPanel estado={estado} />

      <Campo
        key={`titulo-${intento}`}
        etiqueta="Título"
        name="titulo"
        required
        minLength={3}
        maxLength={160}
        defaultValue={estado.valores?.['titulo'] ?? novedad?.titulo ?? ''}
      />

      <AreaTexto
        key={`resumen-${intento}`}
        etiqueta="Resumen"
        name="resumen"
        required
        minLength={10}
        maxLength={400}
        rows={3}
        ayuda="Es lo que se lee en los listados y lo que usan los buscadores. Entre 10 y 400 caracteres."
        defaultValue={estado.valores?.['resumen'] ?? novedad?.resumen ?? ''}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <SelectorMedio
          key={`portadaId-${intento}`}
          medios={medios}
          valorInicial={estado.valores?.['portadaId'] ?? novedad?.portadaId}
        />
        <Selector
          key={`visibilidad-${intento}`}
          etiqueta="Visibilidad"
          name="visibilidad"
          valorInicial={estado.valores?.['visibilidad'] ?? novedad?.visibilidad ?? 'PUBLICA'}
          ayuda="Interna significa que solo la ve el portal del estudiante."
          opciones={[
            { valor: 'PUBLICA', etiqueta: 'Pública' },
            { valor: 'INTERNA', etiqueta: 'Interna' },
          ]}
        />
      </div>

      <EditorBloques
        inicial={bloques}
        etiqueta="Cuerpo de la novedad"
        ayuda="El orden de los bloques es el orden en que se publican."
      />

      <div className="border-borde flex flex-wrap items-center gap-3 border-t pt-5">
        <Boton type="submit" disabled={enviando}>
          {enviando ? 'Guardando…' : novedad ? 'Guardar cambios' : 'Crear novedad'}
        </Boton>
        {!novedad && (
          <p className="text-menor text-texto-suave">
            Se crea como borrador: no se ve en el sitio hasta que la publiques.
          </p>
        )}
      </div>
    </form>
  );
}
