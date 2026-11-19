'use client';

import type { Route } from 'next';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@plataforma/ui';

/**
 * Navegacion del portal del estudiante.
 *
 * Es cliente solo por el enlace activo, igual que la del panel: `usePathname`
 * es lo unico que no se resuelve en el servidor sin volver dinamico el marco.
 *
 * Son pestañas y no una barra lateral porque el portal vive dentro del sitio,
 * con su cabecera y su pie: una segunda barra lateral competiria con la
 * navegacion principal en lugar de complementarla.
 */

const ENTRADAS: { href: Route; etiqueta: string }[] = [
  { href: '/portal', etiqueta: 'Inicio' },
  { href: '/portal/novedades', etiqueta: 'Novedades' },
  { href: '/portal/agenda', etiqueta: 'Agenda' },
  { href: '/portal/recursos', etiqueta: 'Recursos' },
  { href: '/portal/perfil', etiqueta: 'Mi perfil' },
];

export function NavegacionPortal() {
  const actual = usePathname();

  return (
    <nav aria-label="Secciones del portal" className="border-borde border-b">
      <ul className="-mb-px flex gap-1 overflow-x-auto">
        {ENTRADAS.map((entrada) => {
          const activo =
            entrada.href === '/portal'
              ? actual === '/portal'
              : actual === entrada.href || actual.startsWith(`${entrada.href}/`);

          return (
            <li key={entrada.href}>
              <Link
                href={entrada.href}
                aria-current={activo ? 'page' : undefined}
                className={cn(
                  'text-menor block border-b-2 px-4 py-3 font-semibold whitespace-nowrap transition-colors duration-150',
                  activo
                    ? 'border-azul text-azul'
                    : 'text-texto-suave hover:text-texto border-transparent',
                )}
              >
                {entrada.etiqueta}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
