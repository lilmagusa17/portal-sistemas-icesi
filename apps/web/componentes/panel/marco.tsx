'use client';

import type { Route } from 'next';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@plataforma/ui';

/**
 * Navegacion del panel.
 *
 * Es cliente solo por el enlace activo: `usePathname` es lo unico que no se
 * puede resolver en el servidor sin volver dinamico el marco entero.
 *
 * Lo que ve un editor y lo que ve un administrador se decide en el servidor
 * (`esAdmin` viene del layout). Esconder un enlace no protege nada —la API
 * rechaza igual a quien no tiene permiso—, pero evita ofrecer puertas cerradas.
 */

type Entrada = { href: Route; etiqueta: string };

const CONTENIDO: Entrada[] = [
  { href: '/admin/novedades', etiqueta: 'Novedades' },
  { href: '/admin/eventos', etiqueta: 'Eventos' },
  { href: '/admin/paginas', etiqueta: 'Páginas' },
  { href: '/admin/galerias', etiqueta: 'Galerías' },
  { href: '/admin/graduados', etiqueta: 'Graduados' },
  { href: '/admin/trayectorias', etiqueta: 'Trayectorias' },
  { href: '/admin/medios', etiqueta: 'Biblioteca' },
];

const ADMISIONES: Entrada[] = [
  { href: '/admin/inscripciones', etiqueta: 'Inscripciones' },
  { href: '/admin/cuestionario', etiqueta: 'Cuestionario' },
];

const SITIO: Entrada[] = [
  { href: '/admin/usuarios', etiqueta: 'Personas' },
  { href: '/admin/recursos', etiqueta: 'Recursos del portal' },
  { href: '/admin/ajustes', etiqueta: 'Ajustes del sitio' },
];

function Grupo({
  titulo,
  entradas,
  actual,
}: {
  titulo: string;
  entradas: Entrada[];
  actual: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <p className="text-micro text-texto-tenue px-3 pt-4 font-semibold tracking-wide uppercase">
        {titulo}
      </p>
      {entradas.map((entrada) => {
        const activo = actual === entrada.href || actual.startsWith(`${entrada.href}/`);

        return (
          <Link
            key={entrada.href}
            href={entrada.href}
            aria-current={activo ? 'page' : undefined}
            className={cn(
              'text-menor rounded-sutil px-3 py-2 font-semibold transition-colors duration-150',
              activo ? 'bg-azul text-blanco' : 'text-texto hover:bg-fondo-sutil',
            )}
          >
            {entrada.etiqueta}
          </Link>
        );
      })}
    </div>
  );
}

export function NavegacionPanel({ esAdmin }: { esAdmin: boolean }) {
  const actual = usePathname();

  return (
    <nav aria-label="Secciones del panel" className="flex flex-col gap-1 pb-6">
      <Link
        href="/admin"
        aria-current={actual === '/admin' ? 'page' : undefined}
        className={cn(
          'text-menor rounded-sutil px-3 py-2 font-semibold transition-colors duration-150',
          actual === '/admin' ? 'bg-azul text-blanco' : 'text-texto hover:bg-fondo-sutil',
        )}
      >
        Tablero
      </Link>

      <Grupo titulo="Contenido" entradas={CONTENIDO} actual={actual} />
      {esAdmin && <Grupo titulo="Admisiones" entradas={ADMISIONES} actual={actual} />}
      {esAdmin && <Grupo titulo="Sitio" entradas={SITIO} actual={actual} />}
      <Grupo
        titulo="Mi cuenta"
        entradas={[{ href: '/admin/perfil', etiqueta: 'Mi perfil' }]}
        actual={actual}
      />
    </nav>
  );
}
