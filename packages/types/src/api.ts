/**
 * Formas que devuelven los endpoints publicos de la API.
 *
 * Se declaran a mano en vez de derivarse de Prisma: el cliente web no depende
 * del cliente de Prisma, y asi la web compila sin la base de datos presente.
 * Cada tipo refleja el `include` que usa el servicio correspondiente.
 */

import type { EstadoContenido, Modalidad, TipoMedio, Visibilidad } from './contenido';

/** Envoltura de todos los listados paginados de la API. */
export type RespuestaPaginada<T> = {
  datos: T[];
  meta: {
    total: number;
    pagina: number;
    limite: number;
    paginas: number;
  };
};

/** Archivo de la biblioteca de medios, tal como lo exponen los listados. */
export type MedioPublico = {
  id: string;
  url: string;
  alt: string;
  tipo?: TipoMedio;
  credito?: string | null;
  ancho?: number | null;
  alto?: number | null;
};

export type AutorPublico = {
  id: string;
  nombre: string;
  apellido: string | null;
};

export type Novedad = {
  id: string;
  slug: string;
  titulo: string;
  resumen: string;
  /** Cuerpo de forma libre; en el sitio se renderiza con `BloquesContenido`. */
  cuerpo: unknown;
  estado: EstadoContenido;
  visibilidad: Visibilidad;
  publicadoEn: string | null;
  creadoEn: string;
  actualizadoEn: string;
  portada: MedioPublico | null;
  autor: AutorPublico | null;
};

export type Evento = {
  id: string;
  slug: string;
  titulo: string;
  resumen: string | null;
  descripcion: unknown;
  inicioEn: string;
  finEn: string | null;
  lugar: string | null;
  modalidad: Modalidad;
  cupo: number | null;
  enlaceExterno: string | null;
  estado: EstadoContenido;
  visibilidad: Visibilidad;
  portada: MedioPublico | null;
  /** Registros ya hechos, para calcular el cupo restante. */
  _count?: { registros: number };
};

export type ItemGaleria = {
  id: string;
  titulo: string | null;
  descripcion: string | null;
  orden: number;
  medio: MedioPublico;
};

export type Galeria = {
  id: string;
  slug: string;
  titulo: string;
  descripcion: string | null;
  orden: number;
  estado: EstadoContenido;
  /** El listado trae solo el primer item como portada; el detalle, todos. */
  items: ItemGaleria[];
};

export type Graduado = {
  id: string;
  nombre: string;
  cargo: string;
  empresa: string;
  pais: string | null;
  enlacePerfil: string | null;
  testimonio: string | null;
  destacado: boolean;
  orden: number;
  foto: MedioPublico | null;
};

export const TIPOS_TRAYECTORIA = [
  'RUTA_CERTIFICABLE',
  'TRAYECTORIA_OPTATIVA',
  'PROFUNDIZACION',
] as const;

export type TipoTrayectoria = (typeof TIPOS_TRAYECTORIA)[number];

export const NOMBRE_TIPO_TRAYECTORIA: Record<TipoTrayectoria, string> = {
  RUTA_CERTIFICABLE: 'Ruta certificable',
  TRAYECTORIA_OPTATIVA: 'Trayectoria optativa',
  PROFUNDIZACION: 'Profundización',
};

export type Trayectoria = {
  id: string;
  slug: string;
  nombre: string;
  tipo: TipoTrayectoria;
  descripcion: string;
  certificacion: string | null;
  orden: number;
  icono: MedioPublico | null;
};

export type Pagina = {
  id: string;
  slug: string;
  titulo: string;
  resumen: string | null;
  bloques: unknown;
  seoTitulo: string | null;
  seoDescripcion: string | null;
  publicadoEn: string | null;
  actualizadoEn: string;
};

/**
 * Ajustes del sitio. `GET /configuracion` devuelve un diccionario
 * clave -> valor, no un listado, y el panel puede editar cada clave, asi que
 * todos los campos son opcionales: ninguna pagina debe romperse si falta uno.
 */
export type ContactoSitio = {
  direccion?: string;
  telefono?: string;
  email?: string;
};

export type RedesSitio = {
  instagram?: string;
  linkedin?: string;
  youtube?: string;
};

export type DatosPrograma = {
  nombre?: string;
  profundizacion?: string;
  snies?: string;
  duracionSemestres?: number;
  creditos?: number;
  titulo?: string;
  acreditacion?: string;
  facultad?: string;
};

export type AjustesSitio = {
  contacto?: ContactoSitio;
  redes?: RedesSitio;
  programa?: DatosPrograma;
};

export const NOMBRE_MODALIDAD: Record<Modalidad, string> = {
  PRESENCIAL: 'Presencial',
  VIRTUAL: 'Virtual',
  HIBRIDA: 'Híbrida',
};
