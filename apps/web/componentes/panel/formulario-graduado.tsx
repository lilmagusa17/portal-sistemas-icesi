'use client';

import type { GraduadoAdmin, MedioAdmin } from '@plataforma/types';
import { useActionState } from 'react';
import { AreaTexto, Boton, Campo, Casilla } from '@plataforma/ui';
import { guardarGraduado } from '../../acciones/panel';
import { ESTADO_INICIAL_PANEL } from '../../acciones/estados';
import { MensajesPanel } from './mensajes';
import { SelectorMedio } from './selector';

/** Perfil de egresado que se muestra en `/graduados`. */
export function FormularioGraduado({
  graduado,
  medios,
}: {
  graduado?: GraduadoAdmin;
  medios: MedioAdmin[];
}) {
  const [estado, accion, enviando] = useActionState(guardarGraduado, ESTADO_INICIAL_PANEL);
  // La `key` de cada campo cambia en cada intento fallido para remontarlo con lo
  // que se envio; el porque esta en `intento`, en acciones/estados.ts.
  const intento = estado.intento ?? 0;

  return (
    <form action={accion} className="flex flex-col gap-6">
      {graduado && <input type="hidden" name="id" value={graduado.id} />}

      <MensajesPanel estado={estado} />

      <Campo
        key={`nombre-${intento}`}
        etiqueta="Nombre"
        name="nombre"
        required
        minLength={3}
        maxLength={120}
        defaultValue={estado.valores?.['nombre'] ?? graduado?.nombre ?? ''}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <Campo
          key={`cargo-${intento}`}
          etiqueta="Cargo"
          name="cargo"
          required
          maxLength={120}
          defaultValue={estado.valores?.['cargo'] ?? graduado?.cargo ?? ''}
        />
        <Campo
          key={`empresa-${intento}`}
          etiqueta="Empresa"
          name="empresa"
          required
          maxLength={120}
          defaultValue={estado.valores?.['empresa'] ?? graduado?.empresa ?? ''}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Campo
          key={`pais-${intento}`}
          etiqueta="País"
          name="pais"
          maxLength={80}
          defaultValue={estado.valores?.['pais'] ?? graduado?.pais ?? ''}
        />
        <Campo
          key={`enlacePerfil-${intento}`}
          etiqueta="Perfil público"
          name="enlacePerfil"
          type="url"
          maxLength={400}
          ayuda="LinkedIn o similar. Opcional."
          defaultValue={estado.valores?.['enlacePerfil'] ?? graduado?.enlacePerfil ?? ''}
        />
      </div>

      <AreaTexto
        key={`testimonio-${intento}`}
        etiqueta="Testimonio"
        name="testimonio"
        maxLength={600}
        rows={4}
        ayuda="Hasta 600 caracteres. Es la cita que acompaña el perfil."
        defaultValue={estado.valores?.['testimonio'] ?? graduado?.testimonio ?? ''}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <SelectorMedio
          key={`fotoId-${intento}`}
          medios={medios}
          name="fotoId"
          etiqueta="Foto"
          valorInicial={estado.valores?.['fotoId'] ?? graduado?.fotoId}
        />
        <Campo
          key={`orden-${intento}`}
          etiqueta="Orden"
          name="orden"
          type="number"
          min={0}
          defaultValue={estado.valores?.['orden'] ?? graduado?.orden ?? 0}
        />
      </div>

      <Casilla
        key={`destacado-${intento}`}
        name="destacado"
        value="si"
        defaultChecked={
          estado.valores ? estado.valores['destacado'] === 'si' : (graduado?.destacado ?? false)
        }
        etiqueta="Destacado"
        ayuda="Los destacados son los que aparecen en la portada."
      />

      <div className="border-borde flex flex-wrap items-center gap-3 border-t pt-5">
        <Boton type="submit" disabled={enviando}>
          {enviando ? 'Guardando…' : graduado ? 'Guardar cambios' : 'Crear perfil'}
        </Boton>
      </div>
    </form>
  );
}
