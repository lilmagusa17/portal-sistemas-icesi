import Link from 'next/link';
import { Insignia, Tarjeta, TarjetaCuerpo } from '@plataforma/ui';
import { EstadoVacio } from '../../../../componentes/estado-vacio';
import { Paginador } from '../../../../componentes/paginador';
import { fechaLarga } from '../../../../lib/formato';
import { numeroDePagina } from '../../../../lib/panel';
import { novedadesDelPortal } from '../../../../lib/portal';

/**
 * Novedades del programa, publicas e internas.
 *
 * La lista la devuelve `GET /novedades/mias`, que agrega las internas segun el
 * rol de quien pregunta. La insignia dice cuales no estan en el sitio publico:
 * sin ella nadie sabria que lo que lee no se puede reenviar.
 */
export default async function PaginaNovedadesPortal({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string }>;
}) {
  const { pagina } = await searchParams;
  const listado = await novedadesDelPortal(numeroDePagina(pagina), 10);

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2 className="text-titulo-3 font-bold">Novedades</h2>
        <p className="text-texto-suave max-w-prose">
          Lo que publica el programa. Las marcadas como internas solo se ven desde aquí, con sesión.
        </p>
      </div>

      {listado.datos.length === 0 ? (
        <EstadoVacio
          titulo="Todavía no hay novedades"
          descripcion="Cuando el programa publique algo, aparece aquí."
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {listado.datos.map((novedad) => (
            <li key={novedad.id}>
              <Tarjeta interactiva className="relative">
                <TarjetaCuerpo className="gap-2">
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
                  <h3 className="text-titulo-4 font-bold">
                    <Link
                      href={`/portal/novedades/${novedad.slug}`}
                      className="after:absolute after:inset-0 after:content-['']"
                    >
                      {novedad.titulo}
                    </Link>
                  </h3>
                  <p className="text-menor text-texto-suave">{novedad.resumen}</p>
                </TarjetaCuerpo>
              </Tarjeta>
            </li>
          ))}
        </ul>
      )}

      <Paginador base="/portal/novedades" meta={listado.meta} />
    </section>
  );
}
