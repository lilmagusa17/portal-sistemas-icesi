import Link from 'next/link';
import type { AjustesSitio } from '@plataforma/types';
import {
  Contenedor,
  IconoCorreo,
  IconoEnlaceExterno,
  IconoTelefono,
  IconoUbicacion,
} from '@plataforma/ui';
import { ENLACES_UNIVERSIDAD, NAVEGACION, NOMBRE_PROGRAMA, NOMBRE_UNIVERSIDAD } from '../lib/rutas';

/**
 * Pie del sitio. Los datos de contacto y las redes salen de la clave
 * `contacto` y `redes` de la configuracion, editables desde el panel sin tocar
 * codigo. Lo que venga vacio simplemente no se muestra.
 */

const NOMBRE_RED: Record<string, string> = {
  instagram: 'Instagram',
  linkedin: 'LinkedIn',
  youtube: 'YouTube',
};

export function Pie({ ajustes }: { ajustes: AjustesSitio }) {
  const contacto = ajustes.contacto ?? {};
  const redes = Object.entries(ajustes.redes ?? {}).filter(([, url]) => Boolean(url));

  return (
    <footer className="bg-negro text-blanco mt-auto">
      <Contenedor className="grid gap-12 py-16 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-4">
          <p className="text-titulo-4 font-extrabold">
            {NOMBRE_PROGRAMA}
            <span className="block text-base font-medium opacity-70">{NOMBRE_UNIVERSIDAD}</span>
          </p>
          {ajustes.programa?.facultad && (
            <p className="text-menor opacity-70">{ajustes.programa.facultad}</p>
          )}
          {ajustes.programa?.snies && (
            <p className="text-micro opacity-60">SNIES {ajustes.programa.snies}</p>
          )}
        </div>

        <nav aria-labelledby="pie-secciones" className="flex flex-col gap-4">
          <h2 id="pie-secciones" className="text-menor font-bold tracking-wide uppercase">
            Secciones
          </h2>
          <ul className="flex flex-col gap-2">
            {NAVEGACION.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="text-menor underline-offset-4 opacity-80 hover:underline hover:opacity-100"
                >
                  {item.etiqueta}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/contacto"
                className="text-menor underline-offset-4 opacity-80 hover:underline hover:opacity-100"
              >
                Contacto
              </Link>
            </li>
          </ul>
        </nav>

        <div className="flex flex-col gap-4">
          <h2 className="text-menor font-bold tracking-wide uppercase">Contacto</h2>
          <ul className="flex flex-col gap-3">
            {contacto.direccion && (
              <li className="text-menor flex gap-2 opacity-80">
                <IconoUbicacion className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{contacto.direccion}</span>
              </li>
            )}
            {contacto.telefono && (
              <li className="text-menor flex gap-2 opacity-80">
                <IconoTelefono className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <a
                  href={`tel:${contacto.telefono.replace(/[^+\d]/g, '')}`}
                  className="underline-offset-4 hover:underline"
                >
                  {contacto.telefono}
                </a>
              </li>
            )}
            {contacto.email && (
              <li className="text-menor flex gap-2 opacity-80">
                <IconoCorreo className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <a
                  href={`mailto:${contacto.email}`}
                  className="break-all underline-offset-4 hover:underline"
                >
                  {contacto.email}
                </a>
              </li>
            )}
          </ul>

          {redes.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-3">
              {redes.map(([clave, url]) => (
                <li key={clave}>
                  <a
                    href={url as string}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="text-menor underline underline-offset-4 opacity-80 hover:opacity-100"
                  >
                    {NOMBRE_RED[clave] ?? clave}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <nav aria-labelledby="pie-universidad" className="flex flex-col gap-4">
          <h2 id="pie-universidad" className="text-menor font-bold tracking-wide uppercase">
            Universidad
          </h2>
          <ul className="flex flex-col gap-2">
            {ENLACES_UNIVERSIDAD.map((enlace) => (
              <li key={enlace.href}>
                <a
                  href={enlace.href}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="text-menor inline-flex items-start gap-1.5 underline-offset-4 opacity-80 hover:underline hover:opacity-100"
                >
                  {enlace.etiqueta}
                  <IconoEnlaceExterno className="mt-1 size-3.5 shrink-0" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </Contenedor>

      <div className="border-t border-white/15">
        <Contenedor className="text-micro flex flex-col gap-2 py-6 opacity-60 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {NOMBRE_UNIVERSIDAD}. Vigilada Mineducación.
          </p>
          <p>Contenido en construcción: las imágenes y textos son provisionales.</p>
        </Contenedor>
      </div>
    </footer>
  );
}
