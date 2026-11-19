'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { Alerta, Boton, Campo } from '@plataforma/ui';
import { ingresar } from '../acciones/sesion';
import { ESTADO_INICIAL } from '../acciones/estados';

/**
 * Formulario de ingreso.
 *
 * `useActionState` deja el formulario funcionando sin JavaScript: el navegador
 * envia el POST, la accion corre en el servidor y la respuesta vuelve con los
 * errores. Con JavaScript, lo mismo sin recargar.
 */
export function FormularioIngreso({ siguiente }: { siguiente?: string }) {
  const [estado, accion, enviando] = useActionState(ingresar, ESTADO_INICIAL);

  return (
    <form action={accion} className="flex flex-col gap-5" noValidate>
      {/* A donde volver: lo pone el middleware cuando alguien pide una pagina
          con sesion sin tenerla. */}
      {siguiente && <input type="hidden" name="siguiente" value={siguiente} />}
      {estado.errores.length > 0 && (
        <Alerta tono="atencion" titulo="No pudimos iniciar tu sesión">
          <ul className="flex flex-col gap-1">
            {estado.errores.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </Alerta>
      )}

      <Campo
        etiqueta="Correo"
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={estado.valores?.email ?? ''}
        placeholder="tucorreo@correo.com"
      />

      <Campo
        etiqueta="Contraseña"
        name="password"
        type="password"
        autoComplete="current-password"
        required
      />

      <Boton type="submit" ancho="completo" disabled={enviando}>
        {enviando ? 'Entrando…' : 'Entrar'}
      </Boton>

      <p className="text-menor text-texto-suave">
        ¿Olvidaste tu contraseña? Escríbenos a{' '}
        <a
          href="mailto:ingenieriadesistemas@icesi.edu.co"
          className="text-azul font-semibold underline underline-offset-2"
        >
          ingenieriadesistemas@icesi.edu.co
        </a>{' '}
        y te ayudamos.
      </p>

      <p className="text-menor text-texto-suave">
        ¿No tienes cuenta?{' '}
        <Link href="/registro" className="text-azul font-semibold underline underline-offset-2">
          Créala en un minuto
        </Link>
        .
      </p>
    </form>
  );
}
