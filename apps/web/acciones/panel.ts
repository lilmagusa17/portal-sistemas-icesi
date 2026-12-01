'use server';

import type { PermisoDeSubida } from '@plataforma/types';
import { revalidatePath, revalidateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import { instanteDesdeEntrada } from '../lib/formato';
import { llamarApi } from '../lib/sesion';
import type { EstadoPanel } from './estados';

/**
 * Escrituras del panel administrativo.
 *
 * Todo pasa por aqui y no por `fetch` desde el navegador, igual que en el resto
 * del sitio: la cookie de sesion es `httpOnly` y la reenvia el servidor de
 * Next. El panel no conoce la URL de la API.
 *
 * Dos reglas que se repiten en cada accion:
 *
 * - **Se invalida la etiqueta de cache de lo que cambio.** El sitio publico
 *   sirve los listados cacheados; publicar una novedad sin invalidar
 *   `novedades` dejaria la portada vieja hasta un minuto.
 * - **Un campo opcional vacio se manda como cadena vacia, no se omite.** Omitir
 *   significa "no lo toques" en los DTO de la API; mandarlo vacio es lo que
 *   permite borrar un dato que ya estaba guardado.
 * - **Se refresca la pantalla del panel.** Nada de lo que lee el panel se
 *   cachea, pero el enrutador del navegador conserva el arbol que ya pinto: sin
 *   invalidar nada, el mensaje diria "publicada la version 2" al lado de un
 *   encabezado que sigue mostrando la 1. Donde ya hay `revalidateTag` eso basta;
 *   donde el cambio no toca el sitio publico se usa `refrescarPanel`.
 *
 * Los permisos no se revisan aqui: los revisa la API con el rol de la sesion.
 * Una accion de servidor es una ruta publica mas, asi que confiar en que la
 * pantalla ya filtro seria confiar en el cliente.
 */

type Respuesta = { ok: boolean; errores: string[] };

function texto(datos: FormData, campo: string): string {
  const valor = datos.get(campo);
  return typeof valor === 'string' ? valor.trim() : '';
}

function marcada(datos: FormData, campo: string): boolean {
  return datos.get(campo) !== null;
}

/**
 * Campo de varias lineas leido como lista, sin vacias ni repetidas.
 *
 * Una lista corta de correos se escribe mas rapido en un area de texto que en
 * un editor de filas con su boton de agregar y de quitar.
 */
function lineas(datos: FormData, campo: string): string[] {
  const filas = texto(datos, campo)
    .split('\n')
    .map((linea) => linea.trim().toLowerCase())
    .filter(Boolean);

  return [...new Set(filas)];
}

const ES_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Campo numerico opcional del cuerpo.
 *
 * Omitirlo y mandarlo vacio no son lo mismo para la API: los DTO validan el
 * tipo antes que la presencia, asi que un `ancho: ''` seria un 400. Lo que
 * Cloudinary no reporte —la duracion de una imagen, por ejemplo— simplemente
 * no viaja.
 */
function numeroSiHay(datos: FormData, campo: string): Record<string, number> {
  const valor = entero(datos, campo);
  return valor === undefined ? {} : { [campo]: valor };
}

function entero(datos: FormData, campo: string): number | undefined {
  const valor = texto(datos, campo);
  if (!valor) return undefined;
  const numero = Number(valor);
  return Number.isFinite(numero) ? Math.trunc(numero) : undefined;
}

/**
 * Lee el documento que arma el editor de bloques.
 *
 * Viaja como JSON en un campo oculto. Si llega roto se devuelve `null` para que
 * la accion avise, en vez de guardar un documento vacio y borrarle el texto a
 * quien estaba editando.
 */
function documento(datos: FormData, campo: string): unknown[] | null {
  const crudo = texto(datos, campo);
  if (!crudo) return [];
  try {
    const valor: unknown = JSON.parse(crudo);
    return Array.isArray(valor) ? valor : null;
  } catch {
    return null;
  }
}

function fallo(respuesta: Respuesta, respaldo: string): EstadoPanel {
  return {
    errores: respuesta.errores.length > 0 ? respuesta.errores : [respaldo],
    listo: null,
  };
}

const GUARDADO: EstadoPanel = { errores: [], listo: 'Cambios guardados.' };

/**
 * Campos que no se devuelven en el estado.
 *
 * `id` lo pinta la pantalla desde el contenido que esta editando, y `bloques`,
 * `esquema` y `recursos` son los documentos JSON que arman los editores: esos
 * ya conservan lo escrito en su propio estado del navegador y devolverlos
 * seria cargar el estado con kilobytes de texto para nada.
 */
const CAMPOS_NO_DEVUELTOS = new Set(['id', 'bloques', 'esquema', 'recursos']);

/**
 * Nombres de campo que nunca viajan de vuelta.
 *
 * Es una lista por nombre y no por formulario porque lo que hay que impedir es
 * que un campo nuevo con una contrasena acabe en el estado sin que nadie se de
 * cuenta. El formulario de contrasena y el de ingreso, de todas formas, no
 * pasan por aqui.
 */
const ES_SECRETO = /password|contrase/i;

/**
 * Devuelve el estado con lo que la persona acababa de escribir.
 *
 * React reinicia el formulario cuando la accion termina, tambien cuando
 * devolvio errores: los campos sin controlar vuelven a su `defaultValue` y
 * quien administra se queda con la alerta "No pudimos guardar" sobre un
 * formulario vacio. Devolver lo enviado es lo que permite volver a pintarlo.
 *
 * Solo se adjunta cuando hay errores. Un guardado que sale bien se comporta
 * como siempre: redirige a la ficha o muestra "Cambios guardados" sobre los
 * datos que la pantalla acaba de volver a leer.
 */
function recordar(anterior: EstadoPanel, datos: FormData, estado: EstadoPanel): EstadoPanel {
  if (estado.errores.length === 0) return estado;

  const valores: Record<string, string> = {};
  for (const [campo, valor] of datos.entries()) {
    if (typeof valor !== 'string') continue;
    if (CAMPOS_NO_DEVUELTOS.has(campo) || ES_SECRETO.test(campo)) continue;
    // Sin `trim`: se devuelve tal cual se escribio, que es lo que la persona
    // espera ver de vuelta en el campo.
    valores[campo] = valor;
  }

  return { ...estado, valores, intento: (anterior.intento ?? 0) + 1 };
}

/**
 * Obliga a volver a pintar las pantallas del panel.
 *
 * Se invalida `/admin` entero y no una ruta suelta porque el dato que cambio
 * casi siempre se ve en dos sitios: el detalle donde se guardo y el listado o
 * el tablero. No cuesta nada, porque ninguna pantalla del panel esta cacheada.
 */
function refrescarPanel(): void {
  revalidatePath('/admin', 'layout');
}

/* ------------------------------------------------------------------ *
 * Novedades
 * ------------------------------------------------------------------ */

export async function guardarNovedad(anterior: EstadoPanel, datos: FormData): Promise<EstadoPanel> {
  return recordar(anterior, datos, await escribirNovedad(datos));
}

async function escribirNovedad(datos: FormData): Promise<EstadoPanel> {
  const id = texto(datos, 'id');
  const bloques = documento(datos, 'bloques');
  if (!bloques)
    return { errores: ['No pudimos leer el contenido. Recarga e intenta de nuevo.'], listo: null };

  const cuerpo = {
    titulo: texto(datos, 'titulo'),
    resumen: texto(datos, 'resumen'),
    // El cuerpo de una novedad se guarda como `{ bloques: [...] }`; el de una
    // pagina, como arreglo suelto. Asi estaba en la base desde la Fase 2.
    cuerpo: { bloques },
    portadaId: texto(datos, 'portadaId'),
    visibilidad: texto(datos, 'visibilidad') || 'PUBLICA',
  };

  const respuesta = id
    ? await llamarApi<{ id: string }>(`/novedades/${id}`, { metodo: 'PATCH', cuerpo })
    : await llamarApi<{ id: string }>('/novedades', { metodo: 'POST', cuerpo });

  if (!respuesta.ok) return fallo(respuesta, 'No pudimos guardar la novedad');

  revalidateTag('novedades');
  if (id) return GUARDADO;

  redirect(`/admin/novedades/${respuesta.datos?.id ?? ''}`);
}

/* ------------------------------------------------------------------ *
 * Eventos
 * ------------------------------------------------------------------ */

export async function guardarEvento(anterior: EstadoPanel, datos: FormData): Promise<EstadoPanel> {
  return recordar(anterior, datos, await escribirEvento(datos));
}

async function escribirEvento(datos: FormData): Promise<EstadoPanel> {
  const id = texto(datos, 'id');
  const bloques = documento(datos, 'bloques');
  if (!bloques)
    return {
      errores: ['No pudimos leer la descripción. Recarga e intenta de nuevo.'],
      listo: null,
    };

  const inicio = instanteDesdeEntrada(texto(datos, 'inicioEn'));
  if (!inicio) return { errores: ['Falta la fecha y hora de inicio'], listo: null };

  const finCrudo = texto(datos, 'finEn');
  const fin = finCrudo ? instanteDesdeEntrada(finCrudo) : null;
  if (finCrudo && !fin) return { errores: ['La fecha de cierre no es válida'], listo: null };

  const cuerpo = {
    titulo: texto(datos, 'titulo'),
    resumen: texto(datos, 'resumen'),
    descripcion: { bloques },
    inicioEn: inicio,
    ...(fin ? { finEn: fin } : {}),
    lugar: texto(datos, 'lugar'),
    modalidad: texto(datos, 'modalidad') || 'PRESENCIAL',
    // `cupo` tiene minimo 1 en la API: vacio significa sin limite, y eso se
    // dice omitiendo el campo al crear y mandando null no es opcion, asi que
    // al editar se manda solo cuando hay numero.
    ...(entero(datos, 'cupo') !== undefined ? { cupo: entero(datos, 'cupo') } : {}),
    enlaceExterno: texto(datos, 'enlaceExterno'),
    portadaId: texto(datos, 'portadaId'),
    visibilidad: texto(datos, 'visibilidad') || 'PUBLICA',
  };

  const respuesta = id
    ? await llamarApi<{ id: string }>(`/eventos/${id}`, { metodo: 'PATCH', cuerpo })
    : await llamarApi<{ id: string }>('/eventos', { metodo: 'POST', cuerpo });

  if (!respuesta.ok) return fallo(respuesta, 'No pudimos guardar el evento');

  revalidateTag('eventos');
  if (id) return GUARDADO;

  redirect(`/admin/eventos/${respuesta.datos?.id ?? ''}`);
}

/* ------------------------------------------------------------------ *
 * Paginas
 * ------------------------------------------------------------------ */

export async function guardarPagina(anterior: EstadoPanel, datos: FormData): Promise<EstadoPanel> {
  return recordar(anterior, datos, await escribirPagina(datos));
}

async function escribirPagina(datos: FormData): Promise<EstadoPanel> {
  const id = texto(datos, 'id');
  const bloques = documento(datos, 'bloques');
  if (!bloques)
    return { errores: ['No pudimos leer el contenido. Recarga e intenta de nuevo.'], listo: null };

  const cuerpo = {
    titulo: texto(datos, 'titulo'),
    ...(texto(datos, 'slug') ? { slug: texto(datos, 'slug') } : {}),
    resumen: texto(datos, 'resumen'),
    bloques,
    seoTitulo: texto(datos, 'seoTitulo'),
    seoDescripcion: texto(datos, 'seoDescripcion'),
  };

  const respuesta = id
    ? await llamarApi<{ id: string }>(`/paginas/${id}`, { metodo: 'PATCH', cuerpo })
    : await llamarApi<{ id: string }>('/paginas', { metodo: 'POST', cuerpo });

  if (!respuesta.ok) return fallo(respuesta, 'No pudimos guardar la página');

  revalidateTag('paginas');
  if (id) return GUARDADO;

  redirect(`/admin/paginas/${respuesta.datos?.id ?? ''}`);
}

/* ------------------------------------------------------------------ *
 * Galerias
 * ------------------------------------------------------------------ */

export async function guardarGaleria(anterior: EstadoPanel, datos: FormData): Promise<EstadoPanel> {
  return recordar(anterior, datos, await escribirGaleria(datos));
}

async function escribirGaleria(datos: FormData): Promise<EstadoPanel> {
  const id = texto(datos, 'id');

  const cuerpo = {
    titulo: texto(datos, 'titulo'),
    descripcion: texto(datos, 'descripcion'),
    orden: entero(datos, 'orden') ?? 0,
  };

  const respuesta = id
    ? await llamarApi<{ id: string }>(`/galerias/${id}`, { metodo: 'PATCH', cuerpo })
    : await llamarApi<{ id: string }>('/galerias', { metodo: 'POST', cuerpo });

  if (!respuesta.ok) return fallo(respuesta, 'No pudimos guardar la galería');

  revalidateTag('galerias');
  if (id) return GUARDADO;

  redirect(`/admin/galerias/${respuesta.datos?.id ?? ''}`);
}

export async function agregarItemGaleria(
  anterior: EstadoPanel,
  datos: FormData,
): Promise<EstadoPanel> {
  return recordar(anterior, datos, await escribirItemGaleria(datos));
}

async function escribirItemGaleria(datos: FormData): Promise<EstadoPanel> {
  const id = texto(datos, 'id');
  const medioId = texto(datos, 'medioId');
  if (!id || !medioId) return { errores: ['Elige un archivo de la biblioteca'], listo: null };

  const respuesta = await llamarApi(`/galerias/${id}/items`, {
    metodo: 'POST',
    cuerpo: {
      medioId,
      titulo: texto(datos, 'titulo'),
      descripcion: texto(datos, 'descripcion'),
      orden: entero(datos, 'orden') ?? 0,
    },
  });

  if (!respuesta.ok) return fallo(respuesta, 'No pudimos agregar el archivo');

  revalidateTag('galerias');
  return { errores: [], listo: 'Archivo agregado.' };
}

export async function quitarItemGaleria(datos: FormData): Promise<void> {
  const id = texto(datos, 'id');
  const itemId = texto(datos, 'itemId');
  if (!id || !itemId) return;

  await llamarApi(`/galerias/${id}/items/${itemId}`, { metodo: 'DELETE' });
  revalidateTag('galerias');
}

/* ------------------------------------------------------------------ *
 * Graduados y trayectorias
 * ------------------------------------------------------------------ */

export async function guardarGraduado(
  anterior: EstadoPanel,
  datos: FormData,
): Promise<EstadoPanel> {
  return recordar(anterior, datos, await escribirGraduado(datos));
}

async function escribirGraduado(datos: FormData): Promise<EstadoPanel> {
  const id = texto(datos, 'id');

  const cuerpo = {
    nombre: texto(datos, 'nombre'),
    cargo: texto(datos, 'cargo'),
    empresa: texto(datos, 'empresa'),
    pais: texto(datos, 'pais'),
    enlacePerfil: texto(datos, 'enlacePerfil'),
    testimonio: texto(datos, 'testimonio'),
    fotoId: texto(datos, 'fotoId'),
    destacado: marcada(datos, 'destacado'),
    orden: entero(datos, 'orden') ?? 0,
  };

  const respuesta = id
    ? await llamarApi<{ id: string }>(`/graduados/${id}`, { metodo: 'PATCH', cuerpo })
    : await llamarApi<{ id: string }>('/graduados', { metodo: 'POST', cuerpo });

  if (!respuesta.ok) return fallo(respuesta, 'No pudimos guardar el perfil');

  revalidateTag('graduados');
  if (id) return GUARDADO;

  redirect(`/admin/graduados/${respuesta.datos?.id ?? ''}`);
}

export async function guardarTrayectoria(
  anterior: EstadoPanel,
  datos: FormData,
): Promise<EstadoPanel> {
  return recordar(anterior, datos, await escribirTrayectoria(datos));
}

async function escribirTrayectoria(datos: FormData): Promise<EstadoPanel> {
  const id = texto(datos, 'id');

  const cuerpo = {
    nombre: texto(datos, 'nombre'),
    tipo: texto(datos, 'tipo') || 'RUTA_CERTIFICABLE',
    descripcion: texto(datos, 'descripcion'),
    certificacion: texto(datos, 'certificacion'),
    iconoId: texto(datos, 'iconoId'),
    orden: entero(datos, 'orden') ?? 0,
  };

  const respuesta = id
    ? await llamarApi<{ id: string }>(`/trayectorias/${id}`, { metodo: 'PATCH', cuerpo })
    : await llamarApi<{ id: string }>('/trayectorias', { metodo: 'POST', cuerpo });

  if (!respuesta.ok) return fallo(respuesta, 'No pudimos guardar la trayectoria');

  revalidateTag('trayectorias');
  if (id) return GUARDADO;

  redirect(`/admin/trayectorias/${respuesta.datos?.id ?? ''}`);
}

/* ------------------------------------------------------------------ *
 * Estado del contenido
 * ------------------------------------------------------------------ */

/**
 * Rutas y etiquetas de cache por seccion.
 *
 * Es una lista cerrada a proposito: la seccion llega en el formulario y sin
 * esta tabla una peticion inventada podria apuntar a cualquier ruta de la API.
 */
const SECCIONES = {
  novedades: 'novedades',
  eventos: 'eventos',
  paginas: 'paginas',
  galerias: 'galerias',
  graduados: 'graduados',
  trayectorias: 'trayectorias',
} as const;

type Seccion = keyof typeof SECCIONES;

const ESTADOS = ['BORRADOR', 'PUBLICADO', 'ARCHIVADO'] as const;

/**
 * Publica, vuelve a borrador o archiva.
 *
 * Es una sola accion para las seis secciones porque el endpoint es el mismo
 * (`PATCH /<seccion>/:id/estado`) y la pantalla solo cambia el texto del boton.
 */
export async function cambiarEstadoContenido(datos: FormData): Promise<void> {
  const seccion = texto(datos, 'seccion') as Seccion;
  const id = texto(datos, 'id');
  const estado = texto(datos, 'estado');

  if (!(seccion in SECCIONES) || !id) return;
  if (!ESTADOS.includes(estado as (typeof ESTADOS)[number])) return;

  const respuesta = await llamarApi(`/${seccion}/${id}/estado`, {
    metodo: 'PATCH',
    cuerpo: { estado },
  });

  // Se invalida igual si falla: no cuesta nada y evita dejar el sitio mostrando
  // algo distinto de lo que quedo guardado.
  revalidateTag(SECCIONES[seccion]);

  if (!respuesta.ok) {
    console.error(`No se pudo cambiar el estado de ${seccion}/${id}:`, respuesta.errores);
  }
}

/* ------------------------------------------------------------------ *
 * Inscripciones
 * ------------------------------------------------------------------ */

export async function guardarInscripcion(
  anterior: EstadoPanel,
  datos: FormData,
): Promise<EstadoPanel> {
  return recordar(anterior, datos, await escribirRevision(datos));
}

async function escribirRevision(datos: FormData): Promise<EstadoPanel> {
  const id = texto(datos, 'id');
  const estado = texto(datos, 'estado');
  if (!id || !estado) return { errores: ['Falta el estado'], listo: null };

  const respuesta = await llamarApi(`/inscripciones/admin/${id}/estado`, {
    metodo: 'PATCH',
    cuerpo: { estado, notasInternas: texto(datos, 'notasInternas') },
  });

  if (!respuesta.ok) return fallo(respuesta, 'No pudimos actualizar la inscripción');

  refrescarPanel();

  return { errores: [], listo: 'Inscripción actualizada.' };
}

/* ------------------------------------------------------------------ *
 * Cuestionario y ajustes del sitio
 * ------------------------------------------------------------------ */

export async function publicarCuestionario(
  anterior: EstadoPanel,
  datos: FormData,
): Promise<EstadoPanel> {
  return recordar(anterior, datos, await escribirCuestionario(datos));
}

async function escribirCuestionario(datos: FormData): Promise<EstadoPanel> {
  const crudo = texto(datos, 'esquema');

  let esquema: unknown;
  try {
    esquema = JSON.parse(crudo);
  } catch {
    return { errores: ['No pudimos leer las preguntas. Recarga e intenta de nuevo.'], listo: null };
  }

  const respuesta = await llamarApi<{ version: number }>('/inscripciones/formulario', {
    metodo: 'POST',
    cuerpo: {
      titulo: texto(datos, 'titulo'),
      descripcion: texto(datos, 'descripcion'),
      esquema,
    },
  });

  if (!respuesta.ok) return fallo(respuesta, 'No pudimos publicar el cuestionario');

  refrescarPanel();

  return {
    errores: [],
    listo: `Publicada la versión ${respuesta.datos?.version ?? ''} del cuestionario.`,
  };
}

export async function guardarConvocatoria(
  anterior: EstadoPanel,
  datos: FormData,
): Promise<EstadoPanel> {
  return recordar(anterior, datos, await escribirConvocatoria(datos));
}

async function escribirConvocatoria(datos: FormData): Promise<EstadoPanel> {
  const respuesta = await llamarApi('/configuracion/inscripciones', {
    metodo: 'PUT',
    cuerpo: {
      valor: {
        convocatoria: texto(datos, 'convocatoria'),
        abierta: marcada(datos, 'abierta'),
        mensajeCierre: texto(datos, 'mensajeCierre'),
      },
      descripcion: 'Convocatoria vigente del cuestionario de inscripción y si está abierta',
    },
  });

  if (!respuesta.ok) return fallo(respuesta, 'No pudimos guardar la convocatoria');

  revalidateTag('configuracion');
  return GUARDADO;
}

/**
 * Enlaces a recursos del portal del estudiante.
 *
 * Van en la clave `recursos` de configuracion y no en una tabla: son cuatro o
 * cinco direcciones que el programa cambia una vez al año. La lista llega como
 * JSON desde el editor y aqui se vuelve a limpiar, porque una accion de
 * servidor recibe lo que le manden, no solo lo que manda la pantalla.
 */
export async function guardarRecursos(
  _anterior: EstadoPanel,
  datos: FormData,
): Promise<EstadoPanel> {
  const crudo = texto(datos, 'recursos');

  let lista: unknown;
  try {
    lista = JSON.parse(crudo || '[]');
  } catch {
    return { errores: ['No pudimos leer la lista. Recarga e intenta de nuevo.'], listo: null };
  }

  if (!Array.isArray(lista)) {
    return { errores: ['La lista de enlaces llegó mal formada'], listo: null };
  }

  const limpios: { titulo: string; url: string; descripcion?: string }[] = [];
  for (const fila of lista) {
    if (typeof fila !== 'object' || fila === null) continue;
    const titulo = String((fila as Record<string, unknown>)['titulo'] ?? '').trim();
    const url = String((fila as Record<string, unknown>)['url'] ?? '').trim();
    const descripcion = String((fila as Record<string, unknown>)['descripcion'] ?? '').trim();

    if (!titulo || !url) continue;
    // Solo direcciones web: un `javascript:` en un enlace del portal seria un
    // problema de seguridad, y un `mailto:` no es un recurso.
    if (!/^https?:\/\//i.test(url)) {
      return {
        errores: [`La dirección de "${titulo}" debe empezar por http o https`],
        listo: null,
      };
    }

    limpios.push({ titulo, url, ...(descripcion ? { descripcion } : {}) });
  }

  const respuesta = await llamarApi('/configuracion/recursos', {
    metodo: 'PUT',
    cuerpo: {
      valor: limpios,
      descripcion: 'Enlaces a recursos del portal del estudiante',
    },
  });

  if (!respuesta.ok) return fallo(respuesta, 'No pudimos guardar los enlaces');

  revalidateTag('configuracion');
  refrescarPanel();

  return GUARDADO;
}

export async function guardarAjustes(anterior: EstadoPanel, datos: FormData): Promise<EstadoPanel> {
  return recordar(anterior, datos, await escribirAjustes(datos));
}

async function escribirAjustes(datos: FormData): Promise<EstadoPanel> {
  // Los correos de los avisos se revisan antes de guardar nada: un correo mal
  // escrito aqui no se nota: nadie recibe el aviso y nada falla a la vista.
  const avisosRegistros = lineas(datos, 'avisosRegistros');
  const malEscritos = avisosRegistros.filter((correo) => !ES_CORREO.test(correo));
  if (malEscritos.length > 0) {
    return {
      errores: [`Esto no parece un correo: ${malEscritos.join(', ')}`],
      listo: null,
    };
  }

  // Cuatro claves de configuracion en un solo formulario: para quien administra
  // son "los datos del programa" y separarlos en cuatro pantallas no ayuda.
  const peticiones = [
    {
      clave: 'contacto',
      descripcion: 'Datos de contacto que muestra el sitio',
      valor: {
        direccion: texto(datos, 'direccion'),
        telefono: texto(datos, 'telefono'),
        email: texto(datos, 'email'),
      },
    },
    {
      clave: 'redes',
      descripcion: 'Redes sociales del programa',
      valor: {
        instagram: texto(datos, 'instagram'),
        linkedin: texto(datos, 'linkedin'),
        youtube: texto(datos, 'youtube'),
      },
    },
    {
      clave: 'programa',
      descripcion: 'Ficha del programa',
      valor: {
        nombre: texto(datos, 'nombre'),
        profundizacion: texto(datos, 'profundizacion'),
        snies: texto(datos, 'snies'),
        duracionSemestres: entero(datos, 'duracionSemestres') ?? 0,
        creditos: entero(datos, 'creditos') ?? 0,
        titulo: texto(datos, 'tituloOtorgado'),
        acreditacion: texto(datos, 'acreditacion'),
        facultad: texto(datos, 'facultad'),
      },
    },
    {
      clave: 'notificaciones',
      descripcion: 'Correos del programa que reciben los avisos del sitio',
      valor: { registrosEventos: avisosRegistros },
    },
  ];

  const errores: string[] = [];
  for (const peticion of peticiones) {
    const respuesta = await llamarApi(`/configuracion/${peticion.clave}`, {
      metodo: 'PUT',
      cuerpo: { valor: peticion.valor, descripcion: peticion.descripcion },
    });
    if (!respuesta.ok) {
      errores.push(
        ...(respuesta.errores.length > 0
          ? respuesta.errores
          : [`No pudimos guardar "${peticion.clave}"`]),
      );
    }
  }

  revalidateTag('configuracion');

  return errores.length > 0 ? { errores, listo: null } : GUARDADO;
}

/* ------------------------------------------------------------------ *
 * Biblioteca de medios
 * ------------------------------------------------------------------ */

/**
 * Pide a la API el permiso para subir un archivo directo a Cloudinary.
 *
 * La firma no se calcula aqui: eso exigiria la clave secreta de Cloudinary en
 * el proceso de Next, y la unica razon para tenerla alli seria no haber puesto
 * el endpoint en la API, que es donde vive el resto de la autorizacion.
 *
 * Que devuelva `{ habilitada: false }` no es un fallo: es un despliegue sin
 * Cloudinary, donde la biblioteca trabaja registrando archivos por URL.
 */
export async function permisoDeSubida(): Promise<PermisoDeSubida> {
  const respuesta = await llamarApi<PermisoDeSubida>('/medios/subida');
  return respuesta.ok && respuesta.datos ? respuesta.datos : { habilitada: false };
}

/**
 * Registra en la biblioteca un archivo que ya se subio a Cloudinary.
 *
 * Lo llama el componente de subida despues de que Cloudinary confirma, con lo
 * que Cloudinary respondio: la URL definitiva, el `publicId` y las medidas. No
 * se vuelven a medir aqui —seria descargar el archivo otra vez— pero tampoco
 * se confia en ellos para nada que importe: son datos de presentacion, y el
 * `alt`, que es lo que no puede faltar, lo escribio una persona.
 */
export async function registrarMedioSubido(
  _anterior: EstadoPanel,
  datos: FormData,
): Promise<EstadoPanel> {
  const respuesta = await llamarApi('/medios', {
    metodo: 'POST',
    cuerpo: {
      url: texto(datos, 'url'),
      tipo: texto(datos, 'tipo') || 'IMAGEN',
      alt: texto(datos, 'alt'),
      credito: texto(datos, 'credito'),
      publicId: texto(datos, 'publicId'),
      ...numeroSiHay(datos, 'ancho'),
      ...numeroSiHay(datos, 'alto'),
      ...numeroSiHay(datos, 'bytes'),
      ...numeroSiHay(datos, 'duracionSegundos'),
    },
  });

  if (!respuesta.ok) return fallo(respuesta, 'No pudimos registrar el archivo subido');

  refrescarPanel();

  return { errores: [], listo: 'Archivo subido y registrado en la biblioteca.' };
}

export async function registrarMedio(anterior: EstadoPanel, datos: FormData): Promise<EstadoPanel> {
  return recordar(anterior, datos, await escribirMedio(datos));
}

async function escribirMedio(datos: FormData): Promise<EstadoPanel> {
  const respuesta = await llamarApi('/medios', {
    metodo: 'POST',
    cuerpo: {
      url: texto(datos, 'url'),
      tipo: texto(datos, 'tipo') || 'IMAGEN',
      alt: texto(datos, 'alt'),
      credito: texto(datos, 'credito'),
      ...(entero(datos, 'ancho') !== undefined ? { ancho: entero(datos, 'ancho') } : {}),
      ...(entero(datos, 'alto') !== undefined ? { alto: entero(datos, 'alto') } : {}),
    },
  });

  if (!respuesta.ok) return fallo(respuesta, 'No pudimos registrar el archivo');

  refrescarPanel();

  return { errores: [], listo: 'Archivo registrado en la biblioteca.' };
}

export async function actualizarMedio(
  anterior: EstadoPanel,
  datos: FormData,
): Promise<EstadoPanel> {
  return recordar(anterior, datos, await escribirCambioDeMedio(datos));
}

async function escribirCambioDeMedio(datos: FormData): Promise<EstadoPanel> {
  const id = texto(datos, 'id');
  if (!id) return { errores: ['Falta el archivo'], listo: null };

  const respuesta = await llamarApi(`/medios/${id}`, {
    metodo: 'PATCH',
    cuerpo: { alt: texto(datos, 'alt'), credito: texto(datos, 'credito') },
  });

  if (!respuesta.ok) return fallo(respuesta, 'No pudimos guardar el archivo');

  // El mismo archivo aparece en galerias y como portada de novedades y eventos.
  revalidateTag('galerias');
  revalidateTag('novedades');
  revalidateTag('eventos');
  refrescarPanel();

  return GUARDADO;
}

export async function eliminarMedio(_anterior: EstadoPanel, datos: FormData): Promise<EstadoPanel> {
  const id = texto(datos, 'id');
  if (!id) return { errores: ['Falta el archivo'], listo: null };

  const respuesta = await llamarApi(`/medios/${id}`, { metodo: 'DELETE' });
  if (!respuesta.ok) return fallo(respuesta, 'No pudimos borrar el archivo');

  refrescarPanel();

  return { errores: [], listo: 'Archivo borrado.' };
}

/* ------------------------------------------------------------------ *
 * Personas
 * ------------------------------------------------------------------ */

export async function invitarUsuario(anterior: EstadoPanel, datos: FormData): Promise<EstadoPanel> {
  return recordar(anterior, datos, await escribirInvitacion(datos));
}

async function escribirInvitacion(datos: FormData): Promise<EstadoPanel> {
  const respuesta = await llamarApi<{ email: string }>('/usuarios/invitaciones', {
    metodo: 'POST',
    cuerpo: {
      email: texto(datos, 'email'),
      nombre: texto(datos, 'nombre'),
      apellido: texto(datos, 'apellido'),
      rol: texto(datos, 'rol') || 'EDITOR',
    },
  });

  if (!respuesta.ok) return fallo(respuesta, 'No pudimos enviar la invitación');

  refrescarPanel();

  // La contrasena la define quien recibe la invitacion, no quien invita.
  return {
    errores: [],
    listo: `Invitación enviada a ${respuesta.datos?.email ?? texto(datos, 'email')}.`,
  };
}

export async function actualizarUsuario(
  anterior: EstadoPanel,
  datos: FormData,
): Promise<EstadoPanel> {
  return recordar(anterior, datos, await escribirCambioDeUsuario(datos));
}

async function escribirCambioDeUsuario(datos: FormData): Promise<EstadoPanel> {
  const id = texto(datos, 'id');
  if (!id) return { errores: ['Falta la persona'], listo: null };

  const cuerpo: Record<string, string> = {};
  const rol = texto(datos, 'rol');
  const estado = texto(datos, 'estado');
  if (rol) cuerpo['rol'] = rol;
  if (estado) cuerpo['estado'] = estado;

  const respuesta = await llamarApi(`/usuarios/${id}`, { metodo: 'PATCH', cuerpo });

  // La API impide quedarse sin ningun administrador activo y cambiarse el
  // propio rol; esos mensajes hay que mostrarlos, no esconderlos en el log.
  if (!respuesta.ok) return fallo(respuesta, 'No pudimos actualizar la cuenta');

  refrescarPanel();

  return GUARDADO;
}

export async function reenviarInvitacion(
  _anterior: EstadoPanel,
  datos: FormData,
): Promise<EstadoPanel> {
  const id = texto(datos, 'id');
  if (!id) return { errores: ['Falta la persona'], listo: null };

  const respuesta = await llamarApi(`/usuarios/${id}/invitaciones`, { metodo: 'POST' });
  if (!respuesta.ok) return fallo(respuesta, 'No pudimos reenviar la invitación');

  return { errores: [], listo: 'Invitación reenviada.' };
}

export async function cambiarMiPassword(
  _anterior: EstadoPanel,
  datos: FormData,
): Promise<EstadoPanel> {
  const actual = String(datos.get('passwordActual') ?? '');
  const nueva = String(datos.get('passwordNueva') ?? '');
  const repetida = String(datos.get('passwordRepetida') ?? '');

  if (nueva !== repetida) {
    return { errores: ['La contraseña nueva y su repetición no coinciden'], listo: null };
  }

  const respuesta = await llamarApi('/auth/cambiar-password', {
    metodo: 'POST',
    cuerpo: { passwordActual: actual, passwordNueva: nueva },
  });

  if (!respuesta.ok) return fallo(respuesta, 'No pudimos cambiar tu contraseña');

  // La API revoca las otras sesiones al cambiarla; esta sigue viva.
  return { errores: [], listo: 'Contraseña actualizada.' };
}
