'use server';

import { revalidateTag } from 'next/cache';
import { llamarApi } from '../lib/sesion';
import type { EstadoRegistro } from './estados';

/**
 * Registro a un evento desde el sitio.
 *
 * Funciona con sesion y sin ella. Con sesion la API toma los datos de la
 * cuenta e ignora lo que venga en el cuerpo; sin ella exige nombre, correo y
 * la autorizacion de tratamiento de datos.
 */

export async function registrarseAEvento(
  _anterior: EstadoRegistro,
  datos: FormData,
): Promise<EstadoRegistro> {
  const slug = String(datos.get('slug') ?? '');
  if (!slug) return { errores: ['No pudimos identificar el evento'], listo: null };

  const valores = {
    nombre: String(datos.get('nombre') ?? '').trim(),
    email: String(datos.get('email') ?? '').trim(),
    telefono: String(datos.get('telefono') ?? '').trim(),
  };

  const conSesion = datos.get('conSesion') !== null;

  const respuesta = await llamarApi<{ id: string }>(`/eventos/${slug}/registros`, {
    metodo: 'POST',
    cuerpo: conSesion
      ? {}
      : {
          nombre: valores.nombre,
          email: valores.email,
          ...(valores.telefono ? { telefono: valores.telefono } : {}),
          autorizaDatos: datos.get('autorizaDatos') !== null,
        },
  });

  if (!respuesta.ok) {
    return {
      errores:
        respuesta.errores.length > 0
          ? respuesta.errores
          : ['No pudimos registrar tu asistencia. Intenta de nuevo.'],
      listo: null,
      valores,
    };
  }

  // El cupo restante se muestra en la agenda y en el detalle, asi que vale la
  // pena rehacer esas paginas en vez de esperar la revalidacion por tiempo.
  revalidateTag('eventos');

  return {
    errores: [],
    listo: 'Quedaste registrado. Te enviamos la confirmación por correo.',
  };
}
