'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { Alerta, Boton, Campo } from '@plataforma/ui';
import { registrarse } from '../acciones/sesion';
import { ESTADO_INICIAL } from '../acciones/estados';
import { CasillaAutorizacion } from './casilla-autorizacion';

/** Minimo que exige la API. Se repite aqui solo como `minLength` del control. */
const MINIMO_CONTRASENA = 10;

export function FormularioRegistro() {
  const [estado, accion, enviando] = useActionState(registrarse, ESTADO_INICIAL);

  return (
    <form action={accion} className="flex flex-col gap-5" noValidate>
      {estado.errores.length > 0 && (
        <Alerta tono="atencion" titulo="Revisa estos datos">
          <ul className="flex flex-col gap-1">
            {estado.errores.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </Alerta>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <Campo
          etiqueta="Nombre"
          name="nombre"
          autoComplete="given-name"
          required
          defaultValue={estado.valores?.nombre ?? ''}
        />
        <Campo
          etiqueta="Apellido"
          name="apellido"
          autoComplete="family-name"
          defaultValue={estado.valores?.apellido ?? ''}
        />
      </div>

      <Campo
        etiqueta="Correo"
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={estado.valores?.email ?? ''}
        ayuda="Aquí te llegan la confirmación y las novedades de tu inscripción."
      />

      <Campo
        etiqueta="Teléfono"
        name="telefono"
        type="tel"
        autoComplete="tel"
        defaultValue={estado.valores?.telefono ?? ''}
        ayuda="Opcional. Solo lo usamos si admisiones necesita llamarte."
      />

      <Campo
        etiqueta="Contraseña"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        minLength={MINIMO_CONTRASENA}
        ayuda={`Al menos ${MINIMO_CONTRASENA} caracteres. Una frase que recuerdes sirve mejor que una palabra con símbolos.`}
      />

      <CasillaAutorizacion />

      <Boton type="submit" ancho="completo" disabled={enviando}>
        {enviando ? 'Creando tu cuenta…' : 'Crear mi cuenta'}
      </Boton>

      <p className="text-menor text-texto-suave">
        ¿Ya tienes cuenta?{' '}
        <Link href="/ingreso" className="text-azul font-semibold underline underline-offset-2">
          Ingresa aquí
        </Link>
        .
      </p>
    </form>
  );
}
