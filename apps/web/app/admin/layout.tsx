import type { Metadata } from 'next';
import Link from 'next/link';
import { NOMBRE_ROL } from '@plataforma/types';
import { Insignia } from '@plataforma/ui';
import { BotonSalir } from '../../componentes/boton-salir';
import { NavegacionPanel } from '../../componentes/panel/marco';
import { exigirPanel } from '../../lib/panel';

export const metadata: Metadata = {
  title: 'Panel',
  // El panel no existe para los buscadores: ni se indexa ni se sigue.
  robots: { index: false, follow: false },
};

/** Todo el panel depende de la sesion: nada de esto se puede cachear. */
export const dynamic = 'force-dynamic';

/**
 * Marco del panel administrativo.
 *
 * Vive en su propio grupo de rutas, aparte de `(sitio)`: no comparte la
 * cabecera ni el pie publicos porque no es el sitio, es una herramienta. El
 * permiso se exige una vez aqui y vale para todas las pantallas de abajo.
 */
export default async function LayoutPanel({ children }: { children: React.ReactNode }) {
  const perfil = await exigirPanel();

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      <aside className="border-borde bg-blanco flex flex-col gap-4 border-b px-4 py-5 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto lg:border-r lg:border-b-0">
        <div className="flex flex-col gap-1 px-3">
          <Link href="/" className="text-titulo-4 leading-none font-extrabold">
            Icesi
          </Link>
          <p className="text-micro text-texto-suave">Panel · Ingeniería de Sistemas</p>
        </div>

        <div className="border-borde flex flex-col items-start gap-2 border-y px-3 py-4">
          <p className="text-menor font-semibold">
            {perfil.nombre} {perfil.apellido ?? ''}
          </p>
          <Insignia tono="azul">{NOMBRE_ROL[perfil.rol]}</Insignia>
        </div>

        <NavegacionPanel esAdmin={perfil.rol === 'ADMIN'} />

        <div className="border-borde mt-auto flex flex-col items-start gap-3 border-t px-3 pt-4">
          <Link
            href="/"
            className="text-menor text-azul font-semibold underline underline-offset-4"
          >
            Ver el sitio
          </Link>
          <BotonSalir />
        </div>
      </aside>

      <main className="min-w-0 px-5 py-8 sm:px-8 sm:py-10">
        <div className="mx-auto flex max-w-5xl flex-col gap-8">{children}</div>
      </main>
    </div>
  );
}
