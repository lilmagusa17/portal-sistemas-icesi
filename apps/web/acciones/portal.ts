'use server';

import { revalidatePath } from 'next/cache';
import { llamarApi } from '../lib/sesion';
import type { EstadoPanel } from './estados';

/**
 * Escrituras del portal del estudiante.
 *
 * Igual que en el panel: el navegador no habla con la API, la cookie de sesion
 * es `httpOnly` y la reenvia el servidor de Next. Y los permisos los revisa la
 * API, no esta capa: una accion de servidor es una ruta publica mas.
 *
 * Son dos, porque el portal solo deja cambiar la propia cuenta. Todo lo demas
 * que se ve ahi lo publica el programa desde el panel.
 */

function texto(datos: FormData, campo: string): string {
  const valor = datos.get(campo);
  return typeof valor === 'string' ? valor.trim() : '';
}

function fallo(errores: string[], respaldo: string): EstadoPanel {
  return { errores: errores.length > 0 ? errores : [respaldo], listo: null };
}

/** Cambia nombre y apellido de la propia cuenta. */
export async function guardarMiPerfil(
  _anterior: EstadoPanel,
  datos: FormData,
): Promise<EstadoPanel> {
  const nombre = texto(datos, 'nombre');
  if (nombre.length < 2) return { errores: ['Escribe tu nombre'], listo: null };

  const respuesta = await llamarApi('/auth/yo', {
    metodo: 'PATCH',
    // El apellido vacio viaja como cadena vacia a proposito: es lo que permite
    // borrarlo. La API lo guarda como nulo.
    cuerpo: { nombre, apellido: texto(datos, 'apellido') },
  });

  if (!respuesta.ok) return fallo(respuesta.errores, 'No pudimos guardar tus datos');

  // El nombre sale en el saludo del portal y en la cabecera, asi que hay que
  // volver a pintar las dos.
  revalidatePath('/portal', 'layout');

  return { errores: [], listo: 'Tus datos quedaron guardados.' };
}

// El cambio de contrasena no se repite aqui: es la misma operacion que en el
// panel (`cambiarMiPassword`, en acciones/panel.ts) y las dos pantallas usan el
// mismo formulario, en componentes/cuenta.tsx.
