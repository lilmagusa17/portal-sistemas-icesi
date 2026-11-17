import type {
  AjustesSitio,
  Evento,
  Galeria,
  Graduado,
  Novedad,
  Pagina,
  RespuestaPaginada,
  TipoTrayectoria,
  Trayectoria,
} from '@plataforma/types';
import { listar, obtener } from './api';

/**
 * Convierte un fallo de la API en ausencia de dato.
 *
 * Se usa donde el contenido es accesorio: si no llega, la pagina se dibuja sin
 * el. En los detalles (novedad, evento, galeria) no se usa, porque ahi un
 * fallo no puede confundirse con "no existe".
 */
function opcional<T>(promesa: Promise<T | null>): Promise<T | null> {
  return promesa.catch(() => null);
}

/**
 * Consultas del sitio publico, una por bloque de contenido.
 *
 * Cada funcion lleva su etiqueta de cache (`novedades`, `eventos`, ...) para
 * que el panel de administracion pueda invalidar solo lo que cambio cuando se
 * publique algo, sin esperar a que venza la revalidacion por tiempo.
 */

export function novedadesPublicadas(limite = 9, pagina = 1): Promise<RespuestaPaginada<Novedad>> {
  return listar<Novedad>('/novedades', {
    etiqueta: 'novedades',
    parametros: { limite, pagina },
  });
}

export function novedadPorSlug(slug: string): Promise<Novedad | null> {
  return obtener<Novedad>(`/novedades/${slug}`, { etiqueta: 'novedades' });
}

export function proximosEventos(limite = 6, pagina = 1): Promise<RespuestaPaginada<Evento>> {
  return listar<Evento>('/eventos', {
    etiqueta: 'eventos',
    parametros: { limite, pagina },
  });
}

export function eventosPasados(limite = 6, pagina = 1): Promise<RespuestaPaginada<Evento>> {
  return listar<Evento>('/eventos/pasados', {
    etiqueta: 'eventos',
    parametros: { limite, pagina },
  });
}

export function eventoPorSlug(slug: string): Promise<Evento | null> {
  return obtener<Evento>(`/eventos/${slug}`, { etiqueta: 'eventos' });
}

export function galerias(limite = 12): Promise<RespuestaPaginada<Galeria>> {
  return listar<Galeria>('/galerias', { etiqueta: 'galerias', parametros: { limite } });
}

export function galeriaPorSlug(slug: string): Promise<Galeria | null> {
  return obtener<Galeria>(`/galerias/${slug}`, { etiqueta: 'galerias' });
}

export function graduados(
  limite = 24,
  soloDestacados = false,
): Promise<RespuestaPaginada<Graduado>> {
  return listar<Graduado>('/graduados', {
    etiqueta: 'graduados',
    parametros: { limite, ...(soloDestacados ? { destacados: true } : {}) },
  });
}

export function trayectorias(tipo?: TipoTrayectoria): Promise<RespuestaPaginada<Trayectoria>> {
  return listar<Trayectoria>('/trayectorias', {
    etiqueta: 'trayectorias',
    parametros: { limite: 50, ...(tipo ? { tipo } : {}) },
  });
}

/**
 * Cuerpo editable de una pagina fija (por ejemplo `/programa`).
 *
 * A diferencia de una novedad o un evento, aqui la pagina del sitio existe
 * aunque la API no responda: lo unico que falta es el texto editable. Por eso
 * un fallo se trata igual que "todavia no la han creado" y la pagina usa su
 * texto por defecto.
 */
export function paginaPorSlug(slug: string): Promise<Pagina | null> {
  return opcional(obtener<Pagina>(`/paginas/${slug}`, { etiqueta: 'paginas' }));
}

/**
 * Ajustes del sitio. La API ya devuelve un diccionario clave -> valor. Si no
 * responde, el objeto vacio deja que cada bloque caiga en su valor por defecto:
 * esto lo pide el marco del sitio en cada pagina, asi que no puede lanzar.
 */
export async function ajustes(): Promise<AjustesSitio> {
  const configuracion = await opcional(
    obtener<AjustesSitio>('/configuracion', { etiqueta: 'configuracion', revalidar: 300 }),
  );
  return configuracion ?? {};
}
