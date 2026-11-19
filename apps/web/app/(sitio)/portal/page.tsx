import Link from 'next/link';
import { NOMBRE_MODALIDAD } from '@plataforma/types';
import {
  IconoCalendario,
  Insignia,
  Tarjeta,
  TarjetaCuerpo,
  cn,
  variantesBoton,
} from '@plataforma/ui';
import { EstadoVacio } from '../../../componentes/estado-vacio';
import { fechaLarga, franjaEvento } from '../../../lib/formato';
import {
  agendaDelPrograma,
  misRegistros,
  novedadesDelPortal,
  recursosDelEstudiante,
} from '../../../lib/portal';

/**
 * Inicio del portal del estudiante.
 *
 * Reune lo que cambia —novedades y agenda— y deja los enlaces fijos al final.
 * Cada seccion se lee de forma independiente y en paralelo: si una falla
 * devuelve vacio y las demas siguen sirviendo.
 */
export default async function PaginaPortal() {
  const [novedades, agenda, registros, recursos] = await Promise.all([
    novedadesDelPortal(1, 3),
    agendaDelPrograma(3),
    misRegistros(),
    recursosDelEstudiante(),
  ]);

  const registrado = new Set(registros.map((registro) => registro.evento.slug));

  return (
    <>
      <section className="flex flex-col gap-5">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-titulo-3 font-bold">Últimas novedades</h2>
          <Link
            href="/portal/novedades"
            className="text-menor text-azul font-semibold underline underline-offset-4"
          >
            Ver todas
          </Link>
        </div>

        {novedades.datos.length === 0 ? (
          <EstadoVacio
            titulo="Todavía no hay novedades"
            descripcion="Cuando el programa publique algo, aparece aquí."
          />
        ) : (
          <ul className="flex flex-col gap-4">
            {novedades.datos.map((novedad) => (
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
      </section>

      <section className="flex flex-col gap-5">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-titulo-3 font-bold">Lo que viene</h2>
          <Link
            href="/portal/agenda"
            className="text-menor text-azul font-semibold underline underline-offset-4"
          >
            Ver la agenda
          </Link>
        </div>

        {agenda.length === 0 ? (
          <EstadoVacio
            icono={<IconoCalendario />}
            titulo="No hay eventos en agenda"
            descripcion="El programa publica aquí sus charlas, talleres y encuentros."
          />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {agenda.map((evento) => (
              <li key={evento.id}>
                <Tarjeta className="h-full">
                  <TarjetaCuerpo className="gap-2">
                    <p className="text-micro text-texto-tenue font-semibold tracking-wide uppercase">
                      {franjaEvento(evento.inicioEn, evento.finEn)}
                    </p>
                    <h3 className="text-titulo-4 font-bold">{evento.titulo}</h3>
                    <p className="text-menor text-texto-suave">
                      {NOMBRE_MODALIDAD[evento.modalidad]}
                      {evento.lugar ? ` · ${evento.lugar}` : ''}
                    </p>
                    {registrado.has(evento.slug) ? (
                      <Insignia tono="verde">Ya te registraste</Insignia>
                    ) : (
                      <Link
                        href={`/eventos/${evento.slug}`}
                        className={cn(
                          variantesBoton({ variante: 'secundario', tamano: 'pequeno' }),
                          'self-start',
                        )}
                      >
                        Ver y registrarme
                      </Link>
                    )}
                  </TarjetaCuerpo>
                </Tarjeta>
              </li>
            ))}
          </ul>
        )}
      </section>

      {recursos.length > 0 && (
        <section className="flex flex-col gap-5">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="text-titulo-3 font-bold">Recursos</h2>
            <Link
              href="/portal/recursos"
              className="text-menor text-azul font-semibold underline underline-offset-4"
            >
              Ver todos
            </Link>
          </div>

          <ul className="flex flex-wrap gap-3">
            {recursos.slice(0, 4).map((recurso) => (
              <li key={recurso.url}>
                <a
                  href={recurso.url}
                  target="_blank"
                  rel="noreferrer"
                  className={cn(variantesBoton({ variante: 'secundario', tamano: 'pequeno' }))}
                >
                  {recurso.titulo}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
