import type { InscripcionAdmin } from '@plataforma/types';
import { NOMBRE_ESTADO_INSCRIPCION, puedeAdministrar } from '@plataforma/types';
import { fechaHoraPlana } from '../../../../lib/formato';
import { listarPanel } from '../../../../lib/panel';
import { sesionActual } from '../../../../lib/sesion';

/**
 * Exportacion de la bandeja de admisiones a CSV.
 *
 * Es un route handler y no una accion porque la respuesta es un archivo, no una
 * pantalla. El permiso se revisa aqui tambien: una ruta de la web es publica
 * hasta que alguien la cierra, y esta devuelve datos personales.
 *
 * Decisiones del formato, que existen por Excel en espanol:
 *
 * - **Separador `;`**, no coma: con coma, Excel en configuracion regional de
 *   Colombia mete todo en una sola columna.
 * - **BOM al inicio**: sin el, Excel abre el archivo como ANSI y las tildes
 *   salen rotas.
 * - **Estado y fecha legibles**: la columna dice `Recibida`, no `NUEVA`, y la
 *   fecha va como `AAAA-MM-DD HH:mm` en hora de Cali. Quien abre esto es
 *   admisiones, no el programa que lo genero.
 */

const SEPARADOR = ';';
const BOM = '﻿';

/** Comillas dobles alrededor y duplicadas dentro: lo que pide RFC 4180. */
function celda(valor: unknown): string {
  if (valor === null || valor === undefined) return '';
  const texto = typeof valor === 'boolean' ? (valor ? 'Sí' : 'No') : String(valor);
  return `"${texto.replace(/"/g, '""')}"`;
}

export async function GET(peticion: Request) {
  const perfil = await sesionActual();
  if (!perfil || !puedeAdministrar(perfil.rol) || perfil.rol !== 'ADMIN') {
    return new Response('No autorizado', { status: 403 });
  }

  const url = new URL(peticion.url);
  const estado = url.searchParams.get('estado') ?? undefined;
  const convocatoria = url.searchParams.get('convocatoria') ?? undefined;

  // La API pagina a 100 como maximo, asi que se recorren las paginas. El tope
  // de 20 vueltas (2 000 filas) evita que un error de paginacion deje esto
  // pidiendo para siempre.
  const filas: InscripcionAdmin[] = [];
  for (let pagina = 1; pagina <= 20; pagina += 1) {
    const listado = await listarPanel<InscripcionAdmin>('/inscripciones/admin', {
      pagina,
      limite: 100,
      estado,
      convocatoria,
    });

    filas.push(...listado.datos);
    if (pagina >= listado.meta.paginas || listado.datos.length === 0) break;
  }

  // Las columnas de respuestas se arman con la union de claves que aparecen:
  // el cuestionario es versionado y dos inscripciones pueden no tener los
  // mismos campos.
  const claves = [...new Set(filas.flatMap((fila) => Object.keys(fila.respuestas)))].sort();

  const cabecera = ['id', 'convocatoria', 'estado', 'canal', 'recibida', 'tiene_cuenta', ...claves];

  const cuerpo = filas.map((fila) =>
    [
      celda(fila.id),
      celda(fila.convocatoria),
      celda(NOMBRE_ESTADO_INSCRIPCION[fila.estado] ?? fila.estado),
      celda(fila.canal),
      celda(fechaHoraPlana(fila.creadoEn)),
      celda(fila.aspirante ? 'Sí' : 'No'),
      ...claves.map((clave) => celda(fila.respuestas[clave])),
    ].join(SEPARADOR),
  );

  const contenido = [BOM + cabecera.map(celda).join(SEPARADOR), ...cuerpo].join('\r\n');
  const marca = new Date().toISOString().slice(0, 10);

  return new Response(contenido, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="inscripciones-${marca}.csv"`,
      // Datos personales: ni el navegador ni un intermediario deben guardarlos.
      'Cache-Control': 'no-store',
    },
  });
}
