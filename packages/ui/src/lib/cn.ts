import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/**
 * Nombres propios del sistema visual que empiezan por `text-`.
 *
 * tailwind-merge no conoce la escala del manual de marca: sin esto da por
 * hecho que `text-menor` es un color y, al juntarlo con `text-blanco` en el
 * mismo elemento, descarta uno de los dos por creerlos del mismo tipo. Fue
 * exactamente lo que paso con los botones primarios: el tamano se comia al
 * color y el texto quedaba negro sobre azul, 3,82:1 de contraste, por debajo
 * del minimo AA.
 */
const TAMANOS = [
  'micro',
  'menor',
  'base',
  'guia',
  'titulo-4',
  'titulo-3',
  'titulo-2',
  'titulo-1',
  'despliegue',
];

const COLORES = [
  'azul',
  'blanco',
  'negro',
  'morado',
  'verde',
  'amarillo',
  'naranja',
  'gris-1',
  'gris-2',
  'fondo',
  'fondo-sutil',
  'texto',
  'texto-suave',
  'texto-tenue',
  'borde',
  'borde-fuerte',
  'acento',
];

const unir = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [{ text: TAMANOS }],
      'text-color': [{ text: COLORES }],
    },
  },
});

/** Une clases de Tailwind resolviendo conflictos (la ultima gana). */
export function cn(...clases: ClassValue[]): string {
  return unir(clsx(clases));
}
