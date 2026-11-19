import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Alerta, IconoUsuario, Insignia } from '@plataforma/ui';
import { BloquesContenido } from '../../../../../componentes/bloques-contenido';
import { MedioImagen } from '../../../../../componentes/medio-imagen';
import { fechaLarga } from '../../../../../lib/formato';
import { novedadDelPortal } from '../../../../../lib/portal';

type Parametros = { params: Promise<{ slug: string }> };

/**
 * Detalle de una novedad dentro del portal.
 *
 * Existe aparte del detalle publico porque el publico filtra por visibilidad:
 * una novedad interna daria 404 ahi aunque aparezca en este listado. Lo pide a
 * `GET /novedades/mias/:slug`, que decide con el rol de la sesion.
 *
 * No lleva `generateMetadata`: el portal no se indexa y el titulo generico del
 * marco es suficiente. Poner el titulo de una novedad interna en la pestaña
 * tampoco ayuda a nadie.
 */
export default async function PaginaNovedadPortal({ params }: Parametros) {
  const { slug } = await params;
  const novedad = await novedadDelPortal(slug);
  if (!novedad) notFound();

  const autor = novedad.autor
    ? [novedad.autor.nombre, novedad.autor.apellido].filter(Boolean).join(' ')
    : null;

  return (
    <article className="flex max-w-3xl flex-col gap-6">
      <Link
        href="/portal/novedades"
        className="text-menor text-azul font-semibold underline underline-offset-4"
      >
        Volver a novedades
      </Link>

      <div className="flex flex-wrap items-center gap-3">
        {novedad.publicadoEn && (
          <p className="text-micro text-texto-tenue font-semibold tracking-wide uppercase">
            {fechaLarga(novedad.publicadoEn)}
          </p>
        )}
        {novedad.visibilidad === 'INTERNA' && (
          <Insignia tono="morado">Solo para el programa</Insignia>
        )}
      </div>

      <h2 className="text-titulo-2 font-extrabold">{novedad.titulo}</h2>
      <p className="text-mayor text-texto-suave">{novedad.resumen}</p>

      {autor && (
        <p className="text-menor text-texto-suave flex items-center gap-2">
          <IconoUsuario />
          {autor}
        </p>
      )}

      {novedad.portada && (
        <MedioImagen medio={novedad.portada} tamanos="(min-width: 768px) 48rem, 100vw" />
      )}

      {novedad.visibilidad === 'INTERNA' && (
        <Alerta tono="informacion" titulo="Esta novedad no está en el sitio público">
          Se publicó para quienes hacen parte del programa. Si necesitas compartirla por fuera,
          escríbele al programa antes.
        </Alerta>
      )}

      <BloquesContenido contenido={novedad.cuerpo} />
    </article>
  );
}
