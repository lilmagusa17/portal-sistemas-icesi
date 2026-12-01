/**
 * Formas que devuelven los endpoints publicos de la API.
 *
 * Se declaran a mano en vez de derivarse de Prisma: el cliente web no depende
 * del cliente de Prisma, y asi la web compila sin la base de datos presente.
 * Cada tipo refleja el `include` que usa el servicio correspondiente.
 */

import type { EstadoContenido, Modalidad, TipoMedio, Visibilidad } from './contenido';
import type { Rol } from './roles';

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
  /**
   * Identificador del archivo en Cloudinary. Es lo que permite pedir el mismo
   * archivo en otro tamano o sacarle la caratula a un video sin guardar una
   * fila por variante. Vacio en los archivos que no pasaron por ahi.
   */
  publicId?: string | null;
  duracionSegundos?: number | null;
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

/**
 * Enlace del portal del estudiante.
 *
 * Vive en los ajustes del sitio, no en una tabla propia: son cuatro o cinco
 * direcciones que el programa cambia una vez al año, y una tabla con su CRUD
 * seria mas maquinaria que dato.
 */
export type RecursoEstudiante = {
  titulo: string;
  url: string;
  descripcion?: string;
};

/**
 * Correos del programa que reciben los avisos del sitio.
 *
 * No sale por el endpoint publico de configuracion: son direcciones de
 * personas —el director, la asistente— y no datos del programa como la
 * direccion del edificio. El panel la pide por su propia ruta.
 */
export type NotificacionesSitio = {
  /** Reciben un aviso cada vez que alguien se registra a un evento. */
  registrosEventos?: string[];
};

export type AjustesSitio = {
  contacto?: ContactoSitio;
  redes?: RedesSitio;
  programa?: DatosPrograma;
  recursos?: RecursoEstudiante[];
  notificaciones?: NotificacionesSitio;
};

export const NOMBRE_MODALIDAD: Record<Modalidad, string> = {
  PRESENCIAL: 'Presencial',
  VIRTUAL: 'Virtual',
  HIBRIDA: 'Híbrida',
};

/* ------------------------------------------------------------------ *
 * Sesion e inscripciones
 * ------------------------------------------------------------------ */

/** Perfil que devuelve `GET /auth/yo` y los endpoints de ingreso y registro. */
export type Perfil = {
  id: string;
  email: string;
  nombre: string;
  apellido?: string | null;
  rol: Rol;
  emailVerificado: boolean;
};

export const TIPOS_CAMPO = [
  'texto',
  'parrafo',
  'email',
  'telefono',
  'numero',
  'seleccion',
  'casilla',
] as const;

export type TipoCampo = (typeof TIPOS_CAMPO)[number];

export type CampoFormulario = {
  id: string;
  etiqueta: string;
  tipo: TipoCampo;
  obligatorio: boolean;
  ayuda?: string;
  opciones?: string[];
};

export type PasoFormulario = {
  id: string;
  titulo: string;
  descripcion?: string;
  campos: CampoFormulario[];
};

/**
 * Lo que devuelve `GET /inscripciones/formulario`: las preguntas vigentes y el
 * estado de la convocatoria. Las preguntas viven en la base, no en el codigo,
 * asi que la web las pinta a partir de este esquema.
 */
export type FormularioInscripcion = {
  version: number;
  titulo: string;
  descripcion: string | null;
  esquema: { pasos: PasoFormulario[] };
  convocatoria: string;
  abierta: boolean;
  mensajeCierre: string | null;
};

export const ESTADOS_INSCRIPCION = [
  'NUEVA',
  'EN_REVISION',
  'CONTACTADA',
  'ADMITIDA',
  'DESCARTADA',
] as const;

export type EstadoInscripcion = (typeof ESTADOS_INSCRIPCION)[number];

export const NOMBRE_ESTADO_INSCRIPCION: Record<EstadoInscripcion, string> = {
  NUEVA: 'Recibida',
  EN_REVISION: 'En revisión',
  CONTACTADA: 'Contactada',
  ADMITIDA: 'Admitida',
  DESCARTADA: 'No continúa',
};

/** Que significa cada estado para el aspirante, en su portal. */
export const DETALLE_ESTADO_INSCRIPCION: Record<EstadoInscripcion, string> = {
  NUEVA: 'Tenemos tus datos. Admisiones los revisa en los próximos días.',
  EN_REVISION: 'Admisiones está revisando tu inscripción.',
  CONTACTADA: 'Admisiones ya te escribió. Revisa tu correo.',
  ADMITIDA: 'Felicitaciones: tu inscripción avanzó. Admisiones te indica los siguientes pasos.',
  DESCARTADA: 'Esta inscripción no continúa. Puedes escribirnos para conocer otras opciones.',
};

/** Inscripcion propia, como la devuelve `GET /inscripciones/mias`. */
export type InscripcionPropia = {
  id: string;
  estado: EstadoInscripcion;
  convocatoria: string;
  respuestas: Record<string, string | number | boolean>;
  creadoEn: string;
  actualizadoEn: string;
  formulario: { version: number; titulo: string };
};

/** Registro propio a un evento, como lo devuelve `GET /eventos/mis-registros`. */
export type RegistroEventoPropio = {
  id: string;
  creadoEn: string;
  asistio: boolean;
  evento: {
    slug: string;
    titulo: string;
    inicioEn: string;
    finEn: string | null;
    lugar: string | null;
    modalidad: Modalidad;
  };
};
