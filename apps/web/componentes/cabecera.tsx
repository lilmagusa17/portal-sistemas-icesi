'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { cn, IconoCerrar, IconoMenu, variantesBoton } from '@plataforma/ui';
import { NAVEGACION } from '../lib/rutas';
import { EnlaceSesion } from './enlace-sesion';

/**
 * Cabecera del sitio publico.
 *
 * Es un componente de cliente porque necesita la ruta actual para marcar la
 * seccion y abrir o cerrar el menu en movil. El resto del sitio se renderiza
 * en el servidor. La sesion no se consulta aqui: el sitio publico se sirve
 * cacheado y leer la cookie volveria dinamica cada pagina. De eso se encarga
 * `EnlaceSesion`, que pregunta por su cuenta.
 */
export function Cabecera() {
  const ruta = usePathname();
  const [menuAbierto, setMenuAbierto] = useState(false);

  // Cambiar de pagina con el menu abierto debe cerrarlo.
  useEffect(() => {
    setMenuAbierto(false);
  }, [ruta]);

  const esSeccionActual = (href: string) => ruta === href || ruta.startsWith(`${href}/`);

  return (
    <header className="border-borde bg-blanco/90 sticky top-0 z-50 border-b backdrop-blur">
      <div className="mx-auto flex h-18 w-full max-w-6xl items-center gap-6 px-4 sm:px-6 lg:px-8">
        {/*
          Sin `aria-label`: el nombre accesible sale del texto que se ve, que
          ya dice "Icesi Ingeniería de Sistemas". Una etiqueta que diga otra
          cosa —aunque sea mas completa— deja a quien maneja la pagina por voz
          sin poder nombrar el enlace que tiene delante.
        */}
        <Link href="/" className="group flex shrink-0 items-center gap-3">
          {/* Marca tipografica provisional: el logotipo oficial entra en la Fase 11. */}
          <span className="text-titulo-4 text-azul leading-none font-extrabold tracking-tight">
            Icesi
          </span>
          <span className="bg-borde h-7 w-px" aria-hidden="true" />
          <span className="text-menor max-w-36 leading-tight font-semibold">
            Ingeniería de
            <br />
            Sistemas
          </span>
        </Link>

        <nav aria-label="Secciones del sitio" className="ml-auto hidden lg:block">
          <ul className="flex items-center gap-1">
            {NAVEGACION.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={esSeccionActual(item.href) ? 'page' : undefined}
                  className={cn(
                    'rounded-sutil text-menor hover:text-azul hover:bg-fondo-sutil block px-3 py-2 font-semibold transition-colors',
                    esSeccionActual(item.href) && 'text-azul bg-fondo-sutil',
                  )}
                >
                  {item.etiqueta}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto hidden items-center gap-2 lg:ml-0 lg:flex">
          <EnlaceSesion tamano="pequeno" />
          <Link
            href="/inscripcion"
            className={cn(variantesBoton({ variante: 'primario', tamano: 'pequeno' }))}
          >
            Inscríbete
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMenuAbierto((abierto) => !abierto)}
          aria-expanded={menuAbierto}
          aria-controls="menu-movil"
          className="rounded-sutil hover:bg-fondo-sutil ml-auto inline-flex size-11 items-center justify-center lg:hidden"
        >
          {menuAbierto ? <IconoCerrar /> : <IconoMenu />}
          <span className="sr-only">{menuAbierto ? 'Cerrar menú' : 'Abrir menú'}</span>
        </button>
      </div>

      {menuAbierto && (
        <div id="menu-movil" className="border-borde bg-blanco border-t lg:hidden">
          <nav aria-label="Secciones del sitio" className="mx-auto max-w-6xl px-4 py-4 sm:px-6">
            <ul className="flex flex-col gap-1">
              {NAVEGACION.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={esSeccionActual(item.href) ? 'page' : undefined}
                    className={cn(
                      'rounded-sutil hover:bg-fondo-sutil block px-3 py-3 font-semibold',
                      esSeccionActual(item.href) && 'text-azul bg-fondo-sutil',
                    )}
                  >
                    {item.etiqueta}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-col gap-2">
              <Link
                href="/inscripcion"
                className={cn(variantesBoton({ variante: 'primario', ancho: 'completo' }))}
              >
                Inscríbete
              </Link>
              <EnlaceSesion variante="secundario" ancho="completo" />
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
