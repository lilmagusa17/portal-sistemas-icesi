import { inicioSegunRol } from '@plataforma/types';
import { NextResponse } from 'next/server';
import { sesionActual } from '../../../lib/sesion';

/**
 * Estado de la sesion para la cabecera.
 *
 * Devuelve lo minimo: si hay sesion, el nombre de pila y a donde lleva el
 * enlace de cuenta. Se manda la ruta ya resuelta y no el rol: la cabecera solo
 * necesita saber a donde apuntar, y el rol de quien navega no tiene por que
 * viajar al navegador.
 */
export async function GET() {
  const perfil = await sesionActual();

  return NextResponse.json(
    {
      autenticado: perfil !== null,
      nombre: perfil?.nombre ?? null,
      inicio: perfil ? inicioSegunRol(perfil.rol) : null,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
