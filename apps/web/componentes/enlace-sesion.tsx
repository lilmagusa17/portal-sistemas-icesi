'use client';

import type { Route } from 'next';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { cn, variantesBoton } from '@plataforma/ui';

/**
 * Enlace a la cuenta, o a ingresar si no hay sesion.
 *
 * Pregunta por la sesion desde el navegador a proposito. Si la cabecera leyera
 * la cookie en el servidor, Next tendria que renderizar cada pagina del sitio
 * publico por peticion y se perderia el cacheado de la Fase 5. El costo es que
 * el enlace arranca como "Ingresar" y cambia a "Mi cuenta" cuando la respuesta
 * llega: un cambio de etiqueta, sin salto de maquetacion, en un control que
 * nadie necesita en el primer cuadro.
 */

type Estado = { autenticado: boolean; inicio: string | null };

export function EnlaceSesion({
  variante = 'fantasma',
  tamano = 'medio',
  ancho = 'auto',
}: {
  variante?: 'fantasma' | 'secundario';
  tamano?: 'pequeno' | 'medio';
  ancho?: 'auto' | 'completo';
}) {
  const ruta = usePathname();
  const [estado, setEstado] = useState<Estado | null>(null);

  // Se vuelve a preguntar al cambiar de pagina: entrar o salir ocurre en otra
  // ruta y la cabecera no se desmonta.
  useEffect(() => {
    let vigente = true;

    fetch('/sesion/estado', { cache: 'no-store' })
      .then((respuesta) => (respuesta.ok ? (respuesta.json() as Promise<Estado>) : null))
      .then((datos) => {
        if (vigente && datos) setEstado(datos);
      })
      .catch(() => {
        // Sin respuesta se queda el enlace de ingreso, que es lo util.
      });

    return () => {
      vigente = false;
    };
  }, [ruta]);

  const autenticado = estado?.autenticado ?? false;
  // El destino lo decide el servidor segun el rol: un estudiante va a su
  // portal, quien administra al panel y un aspirante a su cuenta.
  const destino = (autenticado ? (estado?.inicio ?? '/aspirante') : '/ingreso') as Route;

  return (
    <Link href={destino} className={cn(variantesBoton({ variante, tamano, ancho }), 'min-w-26')}>
      {autenticado ? 'Mi cuenta' : 'Ingresar'}
    </Link>
  );
}
