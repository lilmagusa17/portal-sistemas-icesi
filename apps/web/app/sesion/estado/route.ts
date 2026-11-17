import { NextResponse } from 'next/server';
import { sesionActual } from '../../../lib/sesion';

/**
 * Estado de la sesion para la cabecera.
 *
 * Devuelve lo minimo: si hay sesion y el nombre de pila. No expone el correo
 * ni el rol, que no hacen falta para decidir la etiqueta de un enlace.
 */
export async function GET() {
  const perfil = await sesionActual();

  return NextResponse.json(
    {
      autenticado: perfil !== null,
      nombre: perfil?.nombre ?? null,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
