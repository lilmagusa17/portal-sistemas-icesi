'use client';

import { useActionState, useEffect, useState } from 'react';
import { Alerta, Boton, Campo } from '@plataforma/ui';
import { registrarseAEvento } from '../acciones/eventos';
import { ESTADO_INICIAL_REGISTRO } from '../acciones/estados';
import { CasillaAutorizacion } from './casilla-autorizacion';

/**
 * Registro a un evento.
 *
 * La pagina del evento se sirve cacheada, asi que la sesion no se puede leer
 * al renderizar: se pregunta desde el navegador. Mientras llega la respuesta se
 * muestra el formulario de invitado, que es el caso mas comun, y si hay cuenta
 * se reemplaza por un boton: los datos ya los tenemos.
 */

type Sesion = { autenticado: boolean; nombre: string | null };

export function RegistroEvento({ slug }: { slug: string }) {
  const [estado, accion, enviando] = useActionState(registrarseAEvento, ESTADO_INICIAL_REGISTRO);
  const [sesion, setSesion] = useState<Sesion | null>(null);

  useEffect(() => {
    let vigente = true;

    fetch('/sesion/estado', { cache: 'no-store' })
      .then((respuesta) => (respuesta.ok ? (respuesta.json() as Promise<Sesion>) : null))
      .then((datos) => {
        if (vigente && datos) setSesion(datos);
      })
      .catch(() => {
        // Sin respuesta queda el formulario de invitado.
      });

    return () => {
      vigente = false;
    };
  }, []);

  if (estado.listo) {
    return (
      <Alerta tono="exito" titulo="Registro confirmado">
        {estado.listo}
      </Alerta>
    );
  }

  const conSesion = sesion?.autenticado === true;

  return (
    <form action={accion} className="flex flex-col gap-4">
      <input type="hidden" name="slug" value={slug} />

      {estado.errores.length > 0 && (
        <Alerta tono="atencion" titulo="No pudimos registrarte">
          <ul className="flex flex-col gap-1">
            {estado.errores.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </Alerta>
      )}

      {conSesion ? (
        <>
          <input type="hidden" name="conSesion" value="si" />
          <p className="text-menor text-texto-suave">
            Te registramos con los datos de tu cuenta
            {sesion?.nombre ? `, ${sesion.nombre}` : ''}.
          </p>
        </>
      ) : (
        <>
          <Campo
            etiqueta="Nombre y apellido"
            name="nombre"
            autoComplete="name"
            required
            defaultValue={estado.valores?.nombre ?? ''}
          />
          <Campo
            etiqueta="Correo"
            name="email"
            type="email"
            autoComplete="email"
            required
            defaultValue={estado.valores?.email ?? ''}
            ayuda="Ahí te llega la confirmación."
          />
          <Campo
            etiqueta="Teléfono"
            name="telefono"
            type="tel"
            autoComplete="tel"
            defaultValue={estado.valores?.telefono ?? ''}
            ayuda="Opcional."
          />
          <CasillaAutorizacion />
        </>
      )}

      <Boton type="submit" ancho="completo" disabled={enviando}>
        {enviando ? 'Registrando…' : 'Registrarme'}
      </Boton>
    </form>
  );
}
