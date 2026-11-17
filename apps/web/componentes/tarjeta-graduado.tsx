import type { Graduado } from '@plataforma/types';
import { IconoEnlaceExterno, Insignia, Tarjeta, TarjetaCuerpo } from '@plataforma/ui';
import { MedioImagen } from './medio-imagen';

/**
 * Perfil de graduado. El testimonio es opcional: si no hay, la tarjeta se
 * queda en nombre, cargo y empresa sin dejar un hueco vacio.
 */
export function TarjetaGraduado({ graduado }: { graduado: Graduado }) {
  return (
    <Tarjeta className="h-full">
      <MedioImagen
        medio={graduado.foto}
        proporcion="cuadrada"
        tamanos="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
      />
      <TarjetaCuerpo className="gap-2">
        {graduado.destacado && <Insignia tono="amarillo">Perfil destacado</Insignia>}
        <p className="text-titulo-4 font-bold">{graduado.nombre}</p>
        <p className="text-menor font-semibold">{graduado.cargo}</p>
        <p className="text-menor text-texto-suave">
          {graduado.empresa}
          {graduado.pais && ` · ${graduado.pais}`}
        </p>
        {graduado.testimonio && (
          <blockquote className="text-menor text-texto-suave border-borde mt-2 border-l-2 pl-3 italic">
            “{graduado.testimonio}”
          </blockquote>
        )}
        {graduado.enlacePerfil && (
          <a
            href={graduado.enlacePerfil}
            target="_blank"
            rel="noreferrer noopener"
            className="text-menor text-azul mt-2 inline-flex items-center gap-1.5 font-semibold underline-offset-4 hover:underline"
          >
            Ver perfil
            <IconoEnlaceExterno className="size-4" />
          </a>
        )}
      </TarjetaCuerpo>
    </Tarjeta>
  );
}
