import type { MedioPublico } from '@plataforma/types';
import { cn } from '@plataforma/ui';
import { caratulaDeVideo } from '../lib/medios';

/**
 * Reproductor de video de la biblioteca.
 *
 * Usa el `<video>` del navegador y no una libreria: los controles nativos ya
 * saben de teclado, de lectores de pantalla y de pantalla completa, y en movil
 * son los que la persona reconoce. Una libreria serian trescientos kilobytes
 * para volver a implementar eso peor.
 *
 * Lo que si hace falta decidir:
 *
 * - **Caratula.** Sin `poster`, un video es un rectangulo negro hasta que
 *   alguien le da play; en movil el navegador ni siquiera carga el primer
 *   fotograma. `caratulaDeVideo` saca uno del propio archivo en Cloudinary.
 * - **`preload="metadata"`.** Trae la duracion y nada mas. Con `auto`, una
 *   pagina con tres videos descargaria tres videos que quiza nadie abra.
 * - **Texto alternativo obligatorio.** Es `aria-label`, porque un `<video>` no
 *   tiene `alt`. Viene del modelo `Medio`, donde tampoco es opcional.
 */

export type PropiedadesMedioVideo = {
  medio: MedioPublico;
  className?: string;
};

export function MedioVideo({ medio, className }: PropiedadesMedioVideo) {
  const caratula = caratulaDeVideo(medio);

  return (
    <video
      controls
      playsInline
      preload="metadata"
      poster={caratula}
      // Sin `poster` el fondo negro del elemento es lo unico que se ve antes
      // de reproducir, asi que al menos que sea el negro de la marca.
      className={cn('bg-negro aspect-16/9 w-full', className)}
      aria-label={medio.alt}
    >
      <source src={medio.url} />
      {/*
        Lo que ve quien tenga un navegador sin soporte, o el video caido. No es
        decorativo: es la unica salida que le queda a esa persona.
      */}
      <p className="p-4">
        Tu navegador no puede reproducir este video.{' '}
        <a href={medio.url} className="underline underline-offset-2">
          Descargar el archivo
        </a>
        .
      </p>
    </video>
  );
}
