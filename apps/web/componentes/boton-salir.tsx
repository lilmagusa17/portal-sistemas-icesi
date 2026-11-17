'use client';

import { useFormStatus } from 'react-dom';
import { Boton } from '@plataforma/ui';
import { salir } from '../acciones/sesion';

/**
 * Cierre de sesion.
 *
 * Es un formulario y no un enlace a proposito: cerrar sesion cambia el estado
 * del servidor, y eso no se hace con un GET que cualquier precarga o
 * prefetch pueda disparar sin querer.
 */
function BotonEnvio() {
  const { pending } = useFormStatus();

  return (
    <Boton type="submit" variante="secundario" tamano="pequeno" disabled={pending}>
      {pending ? 'Saliendo…' : 'Cerrar sesión'}
    </Boton>
  );
}

export function BotonSalir() {
  return (
    <form action={salir}>
      <BotonEnvio />
    </form>
  );
}
