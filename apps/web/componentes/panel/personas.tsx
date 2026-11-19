'use client';

import type { Perfil, UsuarioAdmin } from '@plataforma/types';
import {
  ALCANCE_ROL,
  ESTADOS_USUARIO,
  NOMBRE_ESTADO_USUARIO,
  NOMBRE_ROL,
  ROLES,
} from '@plataforma/types';
import { useActionState } from 'react';
import { Boton, Campo, Insignia } from '@plataforma/ui';
import {
  actualizarUsuario,
  cambiarMiPassword,
  invitarUsuario,
  reenviarInvitacion,
} from '../../acciones/panel';
import { ESTADO_INICIAL_PANEL } from '../../acciones/estados';
import { MensajesPanel } from './mensajes';
import { Selector } from './selector';

/**
 * Invitacion a una cuenta nueva.
 *
 * Quien invita no define la contrasena: la API crea la cuenta en estado
 * invitado y manda un enlace para que la persona la ponga ella misma. Es la
 * razon por la que este formulario no tiene campo de contrasena y no deberia
 * tenerlo nunca.
 */
export function FormularioInvitacion() {
  const [estado, accion, enviando] = useActionState(invitarUsuario, ESTADO_INICIAL_PANEL);

  return (
    <form action={accion} className="flex flex-col gap-5">
      <MensajesPanel estado={estado} />

      <div className="grid gap-5 sm:grid-cols-2">
        <Campo etiqueta="Nombre" name="nombre" required minLength={2} maxLength={80} />
        <Campo etiqueta="Apellido" name="apellido" maxLength={80} ayuda="Opcional." />
      </div>

      <Campo etiqueta="Correo" name="email" type="email" required maxLength={180} />

      <Selector
        etiqueta="Rol"
        name="rol"
        valorInicial="EDITOR"
        ayuda={ALCANCE_ROL.EDITOR}
        opciones={ROLES.map((rol) => ({ valor: rol, etiqueta: NOMBRE_ROL[rol] }))}
      />

      <Boton type="submit" disabled={enviando}>
        {enviando ? 'Enviando…' : 'Enviar invitación'}
      </Boton>
    </form>
  );
}

/**
 * Rol y estado de una persona.
 *
 * El cambio se confirma con un boton y no al soltar el `select`: cambiar el rol
 * de alguien revoca sus sesiones, y un cambio accidental con el teclado sobre
 * una lista desplegable no deberia bastar para sacar a nadie del panel.
 *
 * La propia cuenta no se puede editar aqui: la API lo rechaza (nadie se cambia
 * el rol ni se suspende solo) y es mas claro decirlo que ofrecer un control que
 * siempre falla.
 */
export function FilaUsuario({ usuario, esYo }: { usuario: UsuarioAdmin; esYo: boolean }) {
  const [estado, accion, enviando] = useActionState(actualizarUsuario, ESTADO_INICIAL_PANEL);
  const [invitacion, reenviar, reenviando] = useActionState(
    reenviarInvitacion,
    ESTADO_INICIAL_PANEL,
  );

  if (esYo) {
    return (
      <div className="flex flex-col gap-1">
        <Insignia tono="azul">{NOMBRE_ROL[usuario.rol]}</Insignia>
        <p className="text-micro text-texto-tenue">Es tu cuenta: edítala desde Mi perfil.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <MensajesPanel estado={estado} />
      <MensajesPanel estado={invitacion} />

      <form action={accion} className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="id" value={usuario.id} />
        <div className="min-w-40">
          <Selector
            etiqueta="Rol"
            name="rol"
            valorInicial={usuario.rol}
            opciones={ROLES.map((rol) => ({ valor: rol, etiqueta: NOMBRE_ROL[rol] }))}
          />
        </div>
        <div className="min-w-40">
          <Selector
            etiqueta="Estado"
            name="estado"
            valorInicial={usuario.estado}
            opciones={ESTADOS_USUARIO.map((valor) => ({
              valor,
              etiqueta: NOMBRE_ESTADO_USUARIO[valor],
            }))}
          />
        </div>
        <Boton type="submit" variante="secundario" tamano="pequeno" disabled={enviando}>
          {enviando ? 'Guardando…' : 'Aplicar'}
        </Boton>
      </form>

      {usuario.estado === 'INVITADO' && (
        <form action={reenviar}>
          <input type="hidden" name="id" value={usuario.id} />
          <Boton type="submit" variante="fantasma" tamano="pequeno" disabled={reenviando}>
            {reenviando ? 'Reenviando…' : 'Reenviar invitación'}
          </Boton>
        </form>
      )}
    </div>
  );
}

/** Cambio de la propia contrasena. */
export function FormularioPassword({ perfil }: { perfil: Perfil }) {
  const [estado, accion, enviando] = useActionState(cambiarMiPassword, ESTADO_INICIAL_PANEL);

  return (
    <form action={accion} className="flex flex-col gap-5">
      <MensajesPanel estado={estado} />

      {/* El correo va de solo lectura: cambiarlo tocaria la verificacion y los
          tokens de sesion, y eso no es parte de esta fase. */}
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
