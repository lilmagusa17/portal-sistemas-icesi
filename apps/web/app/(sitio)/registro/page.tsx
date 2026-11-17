import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Contenedor, Tarjeta, TarjetaCuerpo } from '@plataforma/ui';
import { CabeceraPagina } from '../../../componentes/cabecera-pagina';
import { FormularioRegistro } from '../../../componentes/formulario-registro';
import { sesionActual } from '../../../lib/sesion';

export const metadata: Metadata = {
  title: 'Crear cuenta',
  description:
    'Crea tu cuenta de aspirante para inscribirte al programa de Ingeniería de Sistemas de la Universidad Icesi y seguir tu proceso.',
  robots: { index: false, follow: true },
};

export const dynamic = 'force-dynamic';

export default async function PaginaRegistro() {
  if (await sesionActual()) redirect('/aspirante');

  return (
    <>
      <CabeceraPagina
        antetitulo="Tu cuenta"
        titulo="Crea tu cuenta de aspirante"
        descripcion="Con una cuenta tu inscripción queda guardada a tu nombre y puedes volver a verla cuando quieras. También puedes inscribirte sin cuenta."
        migas={[{ href: '/registro', etiqueta: 'Crear cuenta' }]}
      />

      <Contenedor className="py-12 sm:py-16">
        <Tarjeta className="mx-auto max-w-2xl">
          <TarjetaCuerpo className="gap-6 sm:p-8">
            <FormularioRegistro />
          </TarjetaCuerpo>
        </Tarjeta>
      </Contenedor>
    </>
  );
}
