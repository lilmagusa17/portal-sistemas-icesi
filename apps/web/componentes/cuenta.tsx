'use client';

import type { Perfil } from '@plataforma/types';
import { useActionState } from 'react';
import { Boton, Campo } from '@plataforma/ui';
import { cambiarMiPassword } from '../acciones/panel';
import { guardarMiPerfil } from '../acciones/portal';
import { ESTADO_INICIAL_PANEL } from '../acciones/estados';
import { MensajesPanel } from './panel/mensajes';

/**
 * Formularios de la propia cuenta.
 *
 * Viven fuera de `componentes/panel` porque los usan dos zonas: el panel
 * (`/admin/perfil`) y el portal del estudiante (`/portal/perfil`). Es la misma
 * operacion en los dos lados —la API no distingue quien la pide, solo quien
 * tiene sesion— y tenerla dos veces seria garantizar que algun dia se
 * comporten distinto.
 */

/** Nombre y apellido. Lo unico editable de la propia cuenta. */
export function FormularioMisDatos({ perfil }: { perfil: Perfil }) {
  const [estado, accion, enviando] = useActionState(guardarMiPerfil, ESTADO_INICIAL_PANEL);

  return (
    <form action={accion} className="flex flex-col gap-5">
      <MensajesPanel estado={estado} />

      <div className="grid gap-5 sm:grid-cols-2">
        <Campo
          etiqueta="Nombre"
          name="nombre"
          required
          minLength={2}
          maxLength={80}
          defaultValue={perfil.nombre}
        />
        <Campo
          etiqueta="Apellido"
          name="apellido"
          maxLength={80}
          defaultValue={perfil.apellido ?? ''}
          ayuda="Opcional."
        />
      </div>

      <Boton type="submit" disabled={enviando}>
        {enviando ? 'Guardando…' : 'Guardar mis datos'}
      </Boton>
    </form>
  );
}

/** Cambio de la propia contrasena. */
export function FormularioPassword({ perfil }: { perfil: Perfil }) {
  const [estado, accion, enviando] = useActionState(cambiarMiPassword, ESTADO_INICIAL_PANEL);

  return (
    <form action={accion} className="flex flex-col gap-5">
      <MensajesPanel estado={estado} />

      {/* El correo va de solo lectura: cambiarlo tocaria la verificacion y los
          tokens de sesion, y eso no es parte de estas fases. */}
      <Campo etiqueta="Correo" value={perfil.email} readOnly disabled />

      <Campo
        etiqueta="Contraseña actual"
        name="passwordActual"
        type="password"
        required
        autoComplete="current-password"
      />
      <Campo
        etiqueta="Contraseña nueva"
        name="passwordNueva"
        type="password"
        required
        minLength={10}
        autoComplete="new-password"
        ayuda="Al menos 10 caracteres."
      />
      <Campo
        etiqueta="Repite la contraseña nueva"
        name="passwordRepetida"
        type="password"
        required
        minLength={10}
        autoComplete="new-password"
      />

      <Boton type="submit" disabled={enviando}>
        {enviando ? 'Guardando…' : 'Cambiar contraseña'}
      </Boton>
    </form>
  );
}
