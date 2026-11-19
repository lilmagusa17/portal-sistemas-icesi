'use client';

import { useFormStatus } from 'react-dom';
import { Boton, type PropiedadesBoton } from '@plataforma/ui';

/**
 * Boton de envio que se desactiva mientras la accion corre.
 *
 * `useFormStatus` solo funciona dentro del formulario, asi que esto tiene que
 * ser un componente aparte: permite que el formulario que lo contiene siga
 * siendo un componente de servidor.
 */
export function BotonEnvio({
  etiqueta,
  etiquetaEnviando,
  ...resto
}: Omit<PropiedadesBoton, 'type' | 'children'> & {
  etiqueta: string;
  etiquetaEnviando?: string;
}) {
  const { pending } = useFormStatus();

  return (
    <Boton type="submit" disabled={pending} {...resto}>
      {pending ? (etiquetaEnviando ?? `${etiqueta}…`) : etiqueta}
    </Boton>
  );
}
