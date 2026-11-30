'use client';

import type { MedioAdmin, TrayectoriaAdmin } from '@plataforma/types';
import { NOMBRE_TIPO_TRAYECTORIA, TIPOS_TRAYECTORIA } from '@plataforma/types';
import { useActionState } from 'react';
import { AreaTexto, Boton, Campo } from '@plataforma/ui';
import { guardarTrayectoria } from '../../acciones/panel';
import { ESTADO_INICIAL_PANEL } from '../../acciones/estados';
import { MensajesPanel } from './mensajes';
import { Selector, SelectorMedio } from './selector';

/** Rutas, trayectorias optativas y profundizaciones de `/programa`. */
export function FormularioTrayectoria({
  trayectoria,
  medios,
}: {
  trayectoria?: TrayectoriaAdmin;
  medios: MedioAdmin[];
}) {
  const [estado, accion, enviando] = useActionState(guardarTrayectoria, ESTADO_INICIAL_PANEL);
  // La `key` de cada campo cambia en cada intento fallido para remontarlo con lo
  // que se envio; el porque esta en `intento`, en acciones/estados.ts.
  const intento = estado.intento ?? 0;

  return (
    <form action={accion} className="flex flex-col gap-6">
      {trayectoria && <input type="hidden" name="id" value={trayectoria.id} />}

      <MensajesPanel estado={estado} />

      <Campo
        key={`nombre-${intento}`}
        etiqueta="Nombre"
        name="nombre"
        required
        minLength={3}
        maxLength={160}
        defaultValue={estado.valores?.['nombre'] ?? trayectoria?.nombre ?? ''}
      />

      <Selector
        key={`tipo-${intento}`}
        etiqueta="Tipo"
        name="tipo"
        valorInicial={estado.valores?.['tipo'] ?? trayectoria?.tipo ?? 'RUTA_CERTIFICABLE'}
        opciones={TIPOS_TRAYECTORIA.map((tipo) => ({
          valor: tipo,
          etiqueta: NOMBRE_TIPO_TRAYECTORIA[tipo],
        }))}
      />

      <AreaTexto
        key={`descripcion-${intento}`}
        etiqueta="Descripción"
        name="descripcion"
        required
        minLength={10}
        maxLength={800}
        rows={4}
        defaultValue={estado.valores?.['descripcion'] ?? trayectoria?.descripcion ?? ''}
      />

      <Campo
        key={`certificacion-${intento}`}
        etiqueta="Certificación"
        name="certificacion"
        maxLength={200}
        ayuda="Opcional. Por ejemplo: certificación con empresa aliada."
        defaultValue={estado.valores?.['certificacion'] ?? trayectoria?.certificacion ?? ''}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <SelectorMedio
          key={`iconoId-${intento}`}
          medios={medios}
          name="iconoId"
          etiqueta="Ícono"
          valorInicial={estado.valores?.['iconoId'] ?? trayectoria?.iconoId}
        />
        <Campo
          key={`orden-${intento}`}
          etiqueta="Orden"
          name="orden"
          type="number"
          min={0}
          defaultValue={estado.valores?.['orden'] ?? trayectoria?.orden ?? 0}
        />
      </div>

      <div className="border-borde flex flex-wrap items-center gap-3 border-t pt-5">
        <Boton type="submit" disabled={enviando}>
          {enviando ? 'Guardando…' : trayectoria ? 'Guardar cambios' : 'Crear trayectoria'}
        </Boton>
      </div>
    </form>
  );
}
