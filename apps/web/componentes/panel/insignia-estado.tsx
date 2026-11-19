import type { EstadoContenido, Visibilidad } from '@plataforma/types';
import { NOMBRE_ESTADO_CONTENIDO, NOMBRE_VISIBILIDAD } from '@plataforma/types';
import { Insignia } from '@plataforma/ui';

/**
 * Estado de una pieza de contenido.
 *
 * Los tonos no son decorativos: publicado en verde, borrador neutro y
 * archivado en naranja, para que al recorrer el listado se vea de un golpe que
 * falta publicar. El texto siempre acompana al color: nadie tiene que
 * distinguir tonos para leer la tabla.
 */

const TONO = {
  BORRADOR: 'neutro',
  PUBLICADO: 'verde',
  ARCHIVADO: 'naranja',
} as const;

export function InsigniaEstado({ estado }: { estado: EstadoContenido }) {
  return <Insignia tono={TONO[estado]}>{NOMBRE_ESTADO_CONTENIDO[estado]}</Insignia>;
}

/** Solo se muestra cuando es interna: publica es lo normal y no merece ruido. */
export function InsigniaVisibilidad({ visibilidad }: { visibilidad: Visibilidad }) {
  if (visibilidad === 'PUBLICA') return null;
  return <Insignia tono="morado">{NOMBRE_VISIBILIDAD[visibilidad]}</Insignia>;
}
