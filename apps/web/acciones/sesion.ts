'use server';

import type { Perfil } from '@plataforma/types';
import { puedeAdministrar } from '@plataforma/types';
import type { Route } from 'next';
import { redirect } from 'next/navigation';
import { llamarApi, olvidarSesion } from '../lib/sesion';
import type { EstadoFormulario } from './estados';

/**
 * Acciones de sesion.
 *
 * Los formularios no llaman a la API: llaman a estas acciones, que corren en el
 * servidor de Next, reenvian la peticion y copian las cookies. El navegador
 * nunca ve un token.
 */

function texto(datos: FormData, campo: string): string {
  const valor = datos.get(campo);
  return typeof valor === 'string' ? valor.trim() : '';
}

function marcada(datos: FormData, campo: string): boolean {
  return datos.get(campo) !== null;
}

/**
 * A donde se va alguien despues de entrar.
 *
 * Si venia de una pagina protegida, el middleware dejo la ruta en `siguiente` y
 * se la devolvemos. Solo se aceptan rutas de este sitio: una que empiece por
 * `//` o por `http` seria un destino ajeno, y eso convierte el ingreso en un
 * trampolin para llevar a la gente a otra parte con la sesion recien abierta.
 */
function destino(siguiente: string, rol: Perfil['rol']): Route {
  if (siguiente.startsWith('/') && !siguiente.startsWith('//')) return siguiente as Route;
  return puedeAdministrar(rol) ? '/admin' : '/aspirante';
}

export async function ingresar(
  _anterior: EstadoFormulario,
  datos: FormData,
): Promise<EstadoFormulario> {
  const email = texto(datos, 'email');
  const password = String(datos.get('password') ?? '');

  if (!email || !password) {
    return { errores: ['Escribe tu correo y tu contraseña'], valores: { email } };
  }

  const respuesta = await llamarApi<Perfil>('/auth/ingreso', {
    metodo: 'POST',
    cuerpo: { email, password },
    propagarCookies: true,
  });

  if (!respuesta.ok) {
    // La API responde igual con correo inexistente y con clave equivocada, y
    // aqui se conserva ese mensaje: decir cual de los dos falla delata cuentas.
    return {
      errores: respuesta.errores.length > 0 ? respuesta.errores : ['No pudimos iniciar tu sesión'],
      valores: { email },
    };
  }

  redirect(destino(texto(datos, 'siguiente'), respuesta.datos?.rol ?? 'ASPIRANTE'));
}

export async function registrarse(
  _anterior: EstadoFormulario,
  datos: FormData,
): Promise<EstadoFormulario> {
  const valores = {
    nombre: texto(datos, 'nombre'),
    apellido: texto(datos, 'apellido'),
    email: texto(datos, 'email'),
    telefono: texto(datos, 'telefono'),
  };

  const password = String(datos.get('password') ?? '');

  if (!marcada(datos, 'autorizaDatos')) {
    return {
      errores: ['Necesitamos tu autorización para tratar tus datos personales'],
      valores,
    };
  }

  const respuesta = await llamarApi<Perfil>('/auth/registro', {
    metodo: 'POST',
    cuerpo: {
      email: valores.email,
      password,
      nombre: valores.nombre,
      ...(valores.apellido ? { apellido: valores.apellido } : {}),
      ...(valores.telefono ? { telefono: valores.telefono } : {}),
      autorizaDatos: true,
    },
    propagarCookies: true,
  });

  if (!respuesta.ok) {
    return {
      errores: respuesta.errores.length > 0 ? respuesta.errores : ['No pudimos crear tu cuenta'],
      valores,
    };
  }

  redirect('/aspirante');
}

export async function salir(): Promise<void> {
  // Se avisa a la API para invalidar el token de refresco; aunque falle, las
  // cookies del navegador se borran igual.
  await llamarApi('/auth/salir', { metodo: 'POST' });
  await olvidarSesion();
  redirect('/');
}
