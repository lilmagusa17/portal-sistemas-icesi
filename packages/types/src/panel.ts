/**
 * Formas que devuelven los endpoints del panel administrativo.
 *
 * Van aparte de `api.ts` porque los listados del panel traen cosas que el
 * sitio publico no ve: borradores, estado, notas internas y datos de contacto.
 * Igual que alla, se declaran a mano y no se derivan de Prisma: la web compila
 * sin la base de datos presente.
 */

import type { EstadoContenido, Modalidad, TipoMedio, Visibilidad } from './contenido';
import type { AutorPublico, EstadoInscripcion, MedioPublico } from './api';
import type { Rol } from './roles';

export const NOMBRE_ESTADO_CONTENIDO: Record<EstadoContenido, string> = {
  BORRADOR: 'Borrador',
  PUBLICADO: 'Publicado',
  ARCHIVADO: 'Archivado',
};

export const NOMBRE_VISIBILIDAD: Record<Visibilidad, string> = {
  PUBLICA: 'Pública',
  INTERNA: 'Interna',
};

export const NOMBRE_ROL: Record<Rol, string> = {
  ADMIN: 'Administrador',
  EDITOR: 'Editor',
  ESTUDIANTE: 'Estudiante',
  ASPIRANTE: 'Aspirante',
};

/** Qué puede hacer cada rol, para explicarlo al invitar a alguien. */
export const ALCANCE_ROL: Record<Rol, string> = {
  ADMIN: 'Todo el panel: contenido, inscripciones, usuarios y ajustes.',
  EDITOR: 'Contenido y eventos. No ve inscripciones, usuarios ni ajustes.',
  ESTUDIANTE: 'Portal del estudiante. No entra al panel.',
  ASPIRANTE: 'Portal del aspirante. No entra al panel.',
};

export const ESTADOS_USUARIO = ['INVITADO', 'ACTIVO', 'SUSPENDIDO'] as const;

export type EstadoUsuario = (typeof ESTADOS_USUARIO)[number];

export const NOMBRE_ESTADO_USUARIO: Record<EstadoUsuario, string> = {
  INVITADO: 'Invitado',
  ACTIVO: 'Activo',
  SUSPENDIDO: 'Suspendido',
};

/* ------------------------------------------------------------------ *
 * Contenido
 * ------------------------------------------------------------------ */

export type NovedadAdmin = {
  id: string;
  slug: string;
  titulo: string;
  resumen: string;
  cuerpo: unknown;
  estado: EstadoContenido;
  visibilidad: Visibilidad;
  publicadoEn: string | null;
  creadoEn: string;
  actualizadoEn: string;
  portadaId: string | null;
  portada: MedioPublico | null;
  autor: AutorPublico | null;
};

export type EventoAdmin = {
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
  portadaId: string | null;
  portada: MedioPublico | null;
  _count?: { registros: number };
};

export type PaginaAdmin = {
  id: string;
  slug: string;
  titulo: string;
  resumen: string | null;
  bloques: unknown;
  estado: EstadoContenido;
  seoTitulo: string | null;
  seoDescripcion: string | null;
  publicadoEn: string | null;
  actualizadoEn: string;
};

export type GaleriaAdmin = {
  id: string;
  slug: string;
  titulo: string;
  descripcion: string | null;
  orden: number;
  estado: EstadoContenido;
  /** Solo el detalle trae los items; el listado del panel trae su cuenta. */
  items?: {
    id: string;
    titulo: string | null;
    descripcion: string | null;
    orden: number;
    medio: MedioPublico;
  }[];
  _count?: { items: number };
};

export type GraduadoAdmin = {
  id: string;
  nombre: string;
  cargo: string;
  empresa: string;
  pais: string | null;
  enlacePerfil: string | null;
  testimonio: string | null;
  destacado: boolean;
  orden: number;
  estado: EstadoContenido;
  fotoId: string | null;
  foto: MedioPublico | null;
};

export type TrayectoriaAdmin = {
  id: string;
  slug: string;
  nombre: string;
  tipo: 'RUTA_CERTIFICABLE' | 'TRAYECTORIA_OPTATIVA' | 'PROFUNDIZACION';
  descripcion: string;
  certificacion: string | null;
  orden: number;
  estado: EstadoContenido;
  iconoId: string | null;
  icono: MedioPublico | null;
};

export type MedioAdmin = {
  id: string;
  url: string;
  tipo: TipoMedio;
  alt: string;
  credito: string | null;
  ancho: number | null;
  alto: number | null;
  publicId: string | null;
  bytes: number | null;
  duracionSegundos: number | null;
  tags: string[];
  creadoEn: string;
};

/**
 * Lo que la API entrega para subir un archivo directo a Cloudinary.
 *
 * `habilitada: false` no es un error: significa que el despliegue no tiene
 * Cloudinary configurado y que la biblioteca trabaja registrando archivos ya
 * alojados por URL.
 */
export type PermisoDeSubida =
  | { habilitada: false }
  | {
      habilitada: true;
      cloudName: string;
      apiKey: string;
      carpeta: string;
      timestamp: number;
      firma: string;
    };

/* ------------------------------------------------------------------ *
 * Personas e inscripciones
 * ------------------------------------------------------------------ */

export type UsuarioAdmin = {
  id: string;
  email: string;
  nombre: string;
  apellido: string | null;
  telefono: string | null;
  rol: Rol;
  estado: EstadoUsuario;
  emailVerificadoEn: string | null;
  ultimoIngresoEn: string | null;
  creadoEn: string;
};

export type Respuestas = Record<string, string | number | boolean>;

export type InscripcionAdmin = {
  id: string;
  estado: EstadoInscripcion;
  convocatoria: string;
  canal: string | null;
  respuestas: Respuestas;
  creadoEn: string;
  aspirante: { id: string; email: string; nombre: string } | null;
};

export type InscripcionDetalle = {
  id: string;
  estado: EstadoInscripcion;
  convocatoria: string;
  canal: string | null;
  respuestas: Respuestas;
  autorizaDatos: boolean;
  notasInternas: string | null;
  creadoEn: string;
  actualizadoEn: string;
  formulario: { version: number; titulo: string; esquema: unknown };
  aspirante: { id: string; email: string; nombre: string; apellido: string | null } | null;
};

export type ResumenInscripciones = {
  convocatoria: string | null;
  total: number;
  porEstado: Record<EstadoInscripcion, number>;
};

export type RegistroEventoAdmin = {
  id: string;
  nombreInvitado: string | null;
  emailInvitado: string | null;
  telefonoInvitado: string | null;
  asistio: boolean;
  creadoEn: string;
  usuario: { id: string; nombre: string; email: string } | null;
};

/** Lo que devuelve `GET /inscripciones/admin/formulario`. */
export type FormularioPanel = {
  formulario: {
    version: number;
    titulo: string;
    descripcion: string | null;
    /** Json libre: el editor lo valida antes de publicar. */
    esquema: unknown;
    actualizadoEn: string;
  } | null;
  convocatoria: string;
  abierta: boolean;
  mensajeCierre: string | null;
  versiones: number;
};
