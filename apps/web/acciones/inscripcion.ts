'use server';

import type { FormularioInscripcion } from '@plataforma/types';
import { redirect } from 'next/navigation';
import { llamarApi } from '../lib/sesion';
import type { EstadoInscripcion } from './estados';

/**
 * Envio del cuestionario de inscripcion.
 *
 * Las preguntas no estan en el codigo: la accion vuelve a pedir el esquema a la
 * API y con el decide que campos leer del formulario. Asi un cuestionario nuevo
 * no necesita tocar la web, y de paso nadie puede inflar la inscripcion
 * mandando campos que el esquema no declara.
 *
 * La validacion de fondo la hace la API. Aqui solo se arma el cuerpo.
 */

/*
 * Id del campo de autorizacion. El cuerpo de la peticion lleva la autorizacion
 * aparte de las respuestas porque la API la exige como bandera propia: es un
 * requisito legal, no una pregunta mas del cuestionario.
 */
const CAMPO_AUTORIZACION = 'autorizaDatos';

export async function enviarInscripcion(
  _anterior: EstadoInscripcion,
  datos: FormData,
): Promise<EstadoInscripcion> {
  // Campo trampa: esta oculto y fuera del tabulador, asi que si llega con algo
  // escrito el envio es automatizado. Se descarta sin tocar la API.
  if (String(datos.get('sitioWeb') ?? '').trim() !== '') {
    return { errores: ['No pudimos registrar tu inscripción. Intenta de nuevo.'] };
  }

  const formulario = await llamarApi<FormularioInscripcion>('/inscripciones/formulario');

  if (!formulario.ok || !formulario.datos) {
    return {
      errores:
        formulario.errores.length > 0
          ? formulario.errores
          : ['No pudimos cargar el cuestionario. Intenta de nuevo en un momento.'],
    };
  }

  const respuestas: Record<string, string | number | boolean> = {};

  for (const paso of formulario.datos.esquema.pasos) {
    for (const campo of paso.campos) {
      const valor = datos.get(campo.id);

      if (campo.tipo === 'casilla') {
        respuestas[campo.id] = valor !== null;
        continue;
      }

      if (typeof valor !== 'string' || valor.trim() === '') continue;

      respuestas[campo.id] = campo.tipo === 'numero' ? Number(valor) : valor.trim();
    }
  }

  const canal = datos.get('canal');

  const envio = await llamarApi<{ id: string }>('/inscripciones', {
    metodo: 'POST',
    cuerpo: {
      respuestas,
      autorizaDatos: datos.get(CAMPO_AUTORIZACION) !== null,
      ...(typeof canal === 'string' && canal ? { canal } : {}),
    },
  });

  if (!envio.ok) {
    return {
      errores:
        envio.errores.length > 0
          ? envio.errores
          : ['No pudimos registrar tu inscripción. Intenta de nuevo.'],
    };
  }

  redirect('/inscripcion/listo');
}
