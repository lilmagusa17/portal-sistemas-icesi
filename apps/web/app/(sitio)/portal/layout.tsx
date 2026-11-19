import type { Metadata } from 'next';
import { NOMBRE_ROL } from '@plataforma/types';
import { Contenedor, Insignia } from '@plataforma/ui';
import { BotonSalir } from '../../../componentes/boton-salir';
import { NavegacionPortal } from '../../../componentes/portal/navegacion';
import { exigirPortal } from '../../../lib/portal';

export const metadata: Metadata = {
  title: 'Mi portal',
  // Zona con sesion: no se indexa ni se sigue.
  robots: { index: false, follow: false },
};

/** Todo el portal depende de la sesion: nada de esto se puede cachear. */
export const dynamic = 'force-dynamic';

/**
 * Marco del portal del estudiante.
 *
 * Vive dentro del grupo `(sitio)`, con la cabecera y el pie publicos: para un
 * estudiante el portal es una parte mas del sitio del programa, no una
 * herramienta aparte como el panel. Lo que agrega este marco es el saludo y las
 * pestañas de las secciones.
 *
 * El permiso se exige una sola vez aqui y vale para las pantallas de abajo.
 */
export default async function LayoutPortal({ children }: { children: React.ReactNode }) {
  const perfil = await exigirPortal();

  return (
    <>
      <div className="bg-fondo-sutil border-borde border-b">
        <Contenedor className="flex flex-col gap-5 pt-10 pb-0 sm:pt-12">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex flex-col gap-2">
              <p className="text-micro text-texto-tenue font-semibold tracking-wide uppercase">
                Mi portal
              </p>
              <h1 className="text-titulo-2 font-extrabold">Hola, {perfil.nombre}</h1>
              <div>
                <Insignia tono="azul">{NOMBRE_ROL[perfil.rol]}</Insignia>
              </div>
            </div>
            <BotonSalir />
          </div>

          <NavegacionPortal />
        </Contenedor>
      </div>

      <Contenedor className="flex flex-col gap-10 py-10 sm:py-12">{children}</Contenedor>
    </>
  );
}
