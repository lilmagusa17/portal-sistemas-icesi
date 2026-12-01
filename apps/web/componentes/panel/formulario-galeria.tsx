'use client';

import type { GaleriaAdmin, MedioAdmin } from '@plataforma/types';
import { useActionState } from 'react';
import { AreaTexto, Boton, Campo } from '@plataforma/ui';
import { agregarItemGaleria, guardarGaleria } from '../../acciones/panel';
import { ESTADO_INICIAL_PANEL } from '../../acciones/estados';
import { MensajesPanel } from './mensajes';
import { SelectorMedio } from './selector';

/** Datos de la galeria. Los archivos que la componen se manejan abajo. */
export function FormularioGaleria({ galeria }: { galeria?: GaleriaAdmin }) {
  const [estado, accion, enviando] = useActionState(guardarGaleria, ESTADO_INICIAL_PANEL);

  return (
    <form action={accion} className="flex flex-col gap-6">
      {galeria && <input type="hidden" name="id" value={galeria.id} />}

      <MensajesPanel estado={estado} />

      <Campo
        etiqueta="Título"
        name="titulo"
        required
        minLength={3}
        maxLength={160}
        defaultValue={galeria?.titulo ?? ''}
      />

      <AreaTexto
        etiqueta="Descripción"
        name="descripcion"
        maxLength={400}
        rows={3}
        defaultValue={galeria?.descripcion ?? ''}
      />

      <Campo
        etiqueta="Orden"
        name="orden"
        type="number"
        min={0}
        ayuda="Las galerías se muestran de menor a mayor."
        defaultValue={galeria?.orden ?? 0}
      />

      <div className="border-borde flex flex-wrap items-center gap-3 border-t pt-5">
        <Boton type="submit" disabled={enviando}>
          {enviando ? 'Guardando…' : galeria ? 'Guardar cambios' : 'Crear galería'}
        </Boton>
      </div>
    </form>
  );
}

/**
 * Agrega un archivo de la biblioteca a la galeria.
 *
 * Solo se eligen archivos que ya estan en la biblioteca; subirlos es trabajo
 * de esa pantalla. Tampoco hay recorte aqui: el hueco de la retícula es
 * cuadrado y el recorte lo hace el navegador con `object-cover`, asi que
 * recortar el archivo seria perder la foto completa que muestra el visor.
 */
export function FormularioItemGaleria({
  galeriaId,
  medios,
}: {
  galeriaId: string;
  medios: MedioAdmin[];
}) {
  const [estado, accion, enviando] = useActionState(agregarItemGaleria, ESTADO_INICIAL_PANEL);

  return (
    <form action={accion} className="flex flex-col gap-5">
      <input type="hidden" name="id" value={galeriaId} />

      <MensajesPanel estado={estado} />

      <SelectorMedio medios={medios} name="medioId" etiqueta="Archivo" />

      <div className="grid gap-5 sm:grid-cols-2">
        <Campo etiqueta="Título del archivo" name="titulo" maxLength={160} ayuda="Opcional." />
        <Campo etiqueta="Orden" name="orden" type="number" min={0} defaultValue={0} />
      </div>

      <AreaTexto etiqueta="Descripción" name="descripcion" maxLength={400} rows={2} />

      <Boton type="submit" variante="secundario" disabled={enviando}>
        {enviando ? 'Agregando…' : 'Agregar a la galería'}
      </Boton>
    </form>
  );
}
