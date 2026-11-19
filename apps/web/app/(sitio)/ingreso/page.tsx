import type { Metadata } from 'next';
import { puedeAdministrar } from '@plataforma/types';
import { redirect } from 'next/navigation';
import { Contenedor, Tarjeta, TarjetaCuerpo } from '@plataforma/ui';
import { CabeceraPagina } from '../../../componentes/cabecera-pagina';
import { FormularioIngreso } from '../../../componentes/formulario-ingreso';
import { sesionActual } from '../../../lib/sesion';

export const metadata: Metadata = {
  title: 'Ingresar',
  description:
    'Entra a tu cuenta para seguir tu inscripción al programa de Ingeniería de Sistemas de la Universidad Icesi.',
  robots: { index: false, follow: true },
};

/** Lee la cookie de sesion, asi que se renderiza por peticion. */
export const dynamic = 'force-dynamic';

export default async function PaginaIngreso({
  searchParams,
}: {
  searchParams: Promise<{ siguiente?: string }>;
}) {
  const [perfil, { siguiente }] = await Promise.all([sesionActual(), searchParams]);

  // Quien ya entro no tiene nada que hacer aqui: se va a su propia zona.
  if (perfil) redirect(puedeAdministrar(perfil.rol) ? '/admin' : '/aspirante');

  return (
    <>
      <CabeceraPagina
        antetitulo="Tu cuenta"
        titulo="Ingresa a tu cuenta"
        descripcion="Desde aquí sigues el estado de tu inscripción y los eventos a los que te registraste."
        migas={[{ href: '/ingreso', etiqueta: 'Ingresar' }]}
      />

      <Contenedor className="py-12 sm:py-16">
        <Tarjeta className="mx-auto max-w-lg">
          <TarjetaCuerpo className="gap-6 sm:p-8">
            <FormularioIngreso siguiente={siguiente} />
          </TarjetaCuerpo>
        </Tarjeta>
      </Contenedor>
    </>
  );
}
