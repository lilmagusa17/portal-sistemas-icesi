import Image from 'next/image';
import type { MedioPublico } from '@plataforma/types';
import { cn, IconoImagen } from '@plataforma/ui';
import { cargadorCloudinary, esDeCloudinary, esSvg } from '../lib/medios';

/**
 * Imagen que viene de la biblioteca de medios.
 *
 * Tres cosas que resuelve y que no conviene repetir en cada pagina:
 *
 * 1. El `alt` es obligatorio en el modelo `Medio`, asi que siempre hay texto
 *    alternativo: no se inventa aqui ni se deja vacio.
 * 2. De donde sale cada tamano. Lo que esta en Cloudinary lo redimensiona
 *    Cloudinary (`cargadorCloudinary`); lo que es un archivo propio de
 *    `/medios` lo redimensiona Next; los SVG de `/placeholders` se sirven tal
 *    cual, porque el optimizador no los procesa sin `dangerouslyAllowSVG` y
 *    habilitarlo dejaria correr scripts de un SVG subido desde el panel.
 * 3. El hueco vacio. Sin imagen se pinta un marco con un icono y
 *    `aria-hidden`, para que un lector de pantalla no anuncie una decoracion.
 */

export type PropiedadesMedioImagen = {
  medio: MedioPublico | null;
  /** Proporcion del hueco. El recorte lo hace `object-cover`. */
  proporcion?: 'ancha' | 'cuadrada' | 'retrato';
  /** Solo para la imagen principal de la pantalla inicial. */
  prioridad?: boolean;
  /** Pista de tamano para que Next elija la resolucion correcta. */
  tamanos?: string;
  className?: string;
};

const PROPORCIONES = {
  ancha: 'aspect-16/9',
  cuadrada: 'aspect-square',
  retrato: 'aspect-4/5',
} as const;

export function MedioImagen({
  medio,
  proporcion = 'ancha',
  prioridad = false,
  tamanos = '(min-width: 1024px) 33vw, 100vw',
  className,
}: PropiedadesMedioImagen) {
  const marco = cn('bg-fondo-sutil relative overflow-hidden', PROPORCIONES[proporcion], className);

  if (!medio) {
    return (
      <div className={marco} aria-hidden="true">
        <div className="text-gris-1 absolute inset-0 flex items-center justify-center">
          <IconoImagen className="size-10" />
        </div>
      </div>
    );
  }

  return (
    <div className={marco}>
      <Image
        src={medio.url}
        alt={medio.alt}
        fill
        sizes={tamanos}
        priority={prioridad}
        {...(esDeCloudinary(medio.url) ? { loader: cargadorCloudinary } : {})}
        unoptimized={esSvg(medio.url)}
        className="object-cover"
      />
    </div>
  );
}
