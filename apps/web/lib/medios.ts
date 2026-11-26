import type { MedioPublico } from '@plataforma/types';

/**
 * Direcciones de los archivos de la biblioteca.
 *
 * En el sitio conviven tres clases de archivo y cada una se sirve distinto:
 *
 * - **Cloudinary**, lo que se sube desde el panel. Se pide el tamano exacto
 *   que hace falta metiendo una transformacion en la URL. El optimizador de
 *   Next no lo toca: seria pagar dos veces por lo mismo y meter un salto de
 *   red extra entre el navegador y un archivo que ya viene optimizado.
 * - **Archivos propios en `/medios`**, las fotos que entrego el programa y que
 *   prepara `pnpm medios:preparar`. Esos si los optimiza Next, que es lo que
 *   sabe hacer con un archivo local.
 * - **SVG de `/placeholders`**, que se sirven tal cual. El optimizador no
 *   procesa SVG sin `dangerouslyAllowSVG`, y habilitarlo abriria la puerta a
 *   que un SVG subido desde el panel ejecute scripts en el dominio del sitio.
 *
 * Las tres pasan por `MedioImagen`, que elige segun la URL. Aqui solo estan
 * las reglas para construir las direcciones.
 */

const CLOUDINARY = 'https://res.cloudinary.com/';

export function esDeCloudinary(url: string): boolean {
  return url.startsWith(CLOUDINARY);
}

export function esSvg(url: string): boolean {
  return url.split('?', 1)[0]!.endsWith('.svg');
}

/**
 * Mete transformaciones en una URL de Cloudinary.
 *
 * La URL tiene la forma `.../<recurso>/upload/[transformaciones/]<version>/<id>`.
 * Las transformaciones van justo despues de `upload/`, asi que se parte ahi.
 * Si la URL ya trae transformaciones se dejan y las nuevas se anteponen como
 * un paso mas, que es como Cloudinary las encadena.
 */
function conTransformacion(url: string, pasos: string[]): string {
  const corte = url.indexOf('/upload/');
  if (corte === -1) return url;

  const antes = url.slice(0, corte + '/upload/'.length);
  const despues = url.slice(corte + '/upload/'.length);

  return `${antes}${pasos.join(',')}/${despues}`;
}

/**
 * Cargador de `next/image` para Cloudinary.
 *
 * `f_auto` entrega AVIF o WebP segun lo que acepte el navegador y `q_auto`
 * ajusta la compresion a lo que la imagen aguanta sin que se note. `c_limit`
 * reduce pero nunca agranda: pedir 2000 px de una foto de 1200 devolveria la
 * de 1200, no una ampliada y borrosa.
 *
 * Next llama a esta funcion una vez por ancho del `srcset`, asi que de aqui
 * sale la imagen responsiva: cada pantalla descarga el tamano que le toca.
 */
export function cargadorCloudinary({
  src,
  width,
  quality,
}: {
  src: string;
  width: number;
  quality?: number;
}): string {
  return conTransformacion(src, [
    'f_auto',
    quality ? `q_${quality}` : 'q_auto',
    'c_limit',
    `w_${width}`,
  ]);
}

/**
 * Caratula de un video.
 *
 * Un `<video>` sin `poster` es un rectangulo negro hasta que alguien le da
 * play, y en movil ni siquiera carga el primer fotograma para ahorrar datos.
 * Cloudinary sabe sacar un fotograma del video (`so_0`, el segundo cero) y
 * entregarlo como imagen cambiando la extension.
 *
 * Para un video que no esta en Cloudinary no hay caratula que inventar, y se
 * devuelve `undefined`: el reproductor muestra su propio fondo.
 */
export function caratulaDeVideo(medio: MedioPublico, ancho = 1200): string | undefined {
  if (!esDeCloudinary(medio.url)) return undefined;

  const comoImagen = medio.url.replace(/\.[^./]+$/, '.jpg');
  return conTransformacion(comoImagen, ['so_0', 'f_jpg', 'q_auto', `w_${ancho}`]);
}

/** Proporcion real del archivo, para no recortar en el visor. */
export function proporcionDe(medio: MedioPublico): number | undefined {
  if (!medio.ancho || !medio.alto) return undefined;
  return medio.ancho / medio.alto;
}

/** `1:23` a partir de los segundos que reporta Cloudinary. */
export function duracionLegible(segundos: number): string {
  const minutos = Math.floor(segundos / 60);
  const resto = Math.round(segundos % 60);
  return `${minutos}:${String(resto).padStart(2, '0')}`;
}
