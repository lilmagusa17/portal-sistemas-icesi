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

  return (
    <form action={accion} className="flex flex-col gap-6">
      {graduado && <input type="hidden" name="id" value={graduado.id} />}

      <MensajesPanel estado={estado} />

      <Campo
        etiqueta="Nombre"
        name="nombre"
        required
        minLength={3}
        maxLength={120}
        defaultValue={graduado?.nombre ?? ''}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <Campo
          etiqueta="Cargo"
          name="cargo"
          required
          maxLength={120}
          defaultValue={graduado?.cargo ?? ''}
        />
        <Campo
          etiqueta="Empresa"
          name="empresa"
          required
          maxLength={120}
          defaultValue={graduado?.empresa ?? ''}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Campo etiqueta="País" name="pais" maxLength={80} defaultValue={graduado?.pais ?? ''} />
        <Campo
          etiqueta="Perfil público"
          name="enlacePerfil"
          type="url"
          maxLength={400}
          ayuda="LinkedIn o similar. Opcional."
          defaultValue={graduado?.enlacePerfil ?? ''}
        />
      </div>

      <AreaTexto
        etiqueta="Testimonio"
        name="testimonio"
        maxLength={600}
        rows={4}
        ayuda="Hasta 600 caracteres. Es la cita que acompaña el perfil."
        defaultValue={graduado?.testimonio ?? ''}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <SelectorMedio
          medios={medios}
          name="fotoId"
          etiqueta="Foto"
          valorInicial={graduado?.fotoId}
        />
        <Campo
          etiqueta="Orden"
          name="orden"
          type="number"
          min={0}
          defaultValue={graduado?.orden ?? 0}
        />
      </div>

      <Casilla
        name="destacado"
        value="si"
        defaultChecked={graduado?.destacado ?? false}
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
