import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Contenedor,
  IconoVerificado,
  Tarjeta,
  TarjetaCuerpo,
  cn,
  variantesBoton,
} from '@plataforma/ui';
import { sesionActual } from '../../../../lib/sesion';

export const metadata: Metadata = {
  title: 'Inscripción enviada',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

/** Pantalla de acuse: confirma lo que pasa ahora y no promete admision. */
export default async function PaginaInscripcionLista() {
  const perfil = await sesionActual();

  return (
    <Contenedor className="py-16 sm:py-24">
      <Tarjeta className="mx-auto max-w-xl">
        <TarjetaCuerpo className="items-start gap-5 sm:p-10">
          <span className="bg-verde/15 text-verde inline-flex size-12 items-center justify-center rounded-full">
            <IconoVerificado className="size-6" aria-hidden="true" />
          </span>

          <h1 className="text-titulo-2 font-extrabold">Recibimos tu inscripción</h1>

          <p className="text-guia text-texto-suave">
            Te enviamos un correo de confirmación. El equipo de admisiones revisa tus datos y te
            contacta para contarte los siguientes pasos.
          </p>

          <p className="text-menor text-texto-suave">
            Esto no es una admisión: es el registro de tu interés en el programa. El trámite formal
            lo gestiona la Universidad.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            {perfil ? (
              <Link href="/aspirante" className={cn(variantesBoton())}>
                Ver el estado en mi cuenta
              </Link>
            ) : (
              <Link href="/registro" className={cn(variantesBoton())}>
                Crear una cuenta para seguirla
              </Link>
            )}
            <Link href="/eventos" className={cn(variantesBoton({ variante: 'secundario' }))}>
              Ver próximos eventos
            </Link>
          </div>
        </TarjetaCuerpo>
      </Tarjeta>
    </Contenedor>
  );
}
