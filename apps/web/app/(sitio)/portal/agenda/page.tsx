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
import { EstadoVacio } from '../../../../componentes/estado-vacio';
import { fechaLarga, franjaEvento } from '../../../../lib/formato';
import { agendaDelPrograma, misRegistros } from '../../../../lib/portal';

/**
 * Agenda del programa y los registros propios.
 *
 * El registro en si no se hace aqui: lleva a la pagina publica del evento, que
 * ya resuelve el formulario con y sin sesion desde la Fase 6. Repetir ese
 * formulario seria mantener dos caminos para la misma cosa.
 *
 * Cancelar un registro sigue sin existir —no hay endpoint— y por eso tampoco se
 * ofrece un boton que no haria nada.
 */
export default async function PaginaAgendaPortal() {
  const [agenda, registros] = await Promise.all([agendaDelPrograma(30), misRegistros()]);
  const registrado = new Set(registros.map((registro) => registro.evento.slug));

  const pasados = registros.filter((registro) => new Date(registro.evento.inicioEn) < new Date());

  return (
    <>
      <section className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h2 className="text-titulo-3 font-bold">Lo que viene</h2>
          <p className="text-texto-suave max-w-prose">
            Charlas, talleres y encuentros del programa. El registro se hace en la página del
            evento.
          </p>
        </div>

        {agenda.length === 0 ? (
          <EstadoVacio
            icono={<IconoCalendario />}
            titulo="No hay eventos en agenda"
            descripcion="Cuando el programa publique uno, aparece aquí."
          />
        ) : (
          <ul className="flex flex-col gap-4">
            {agenda.map((evento) => (
              <li key={evento.id}>
                <Tarjeta>
                  <TarjetaCuerpo className="gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-col gap-1">
                      <p className="text-micro text-texto-tenue font-semibold tracking-wide uppercase">
                        {franjaEvento(evento.inicioEn, evento.finEn)}
                      </p>
                      <h3 className="text-titulo-4 font-bold">{evento.titulo}</h3>
                      <p className="text-menor text-texto-suave">
                        {NOMBRE_MODALIDAD[evento.modalidad]}
                        {evento.lugar ? ` · ${evento.lugar}` : ''}
                        {evento.cupo ? ` · ${evento.cupo} cupos` : ''}
                      </p>
                    </div>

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

      {pasados.length > 0 && (
        <section className="flex flex-col gap-5">
          <h2 className="text-titulo-3 font-bold">A los que fuiste</h2>
          <ul className="flex flex-col gap-3">
            {pasados.map((registro) => (
              <li
                key={registro.id}
                className="border-borde rounded-media flex flex-wrap items-center justify-between gap-3 border p-4"
              >
                <div className="flex flex-col">
                  <p className="text-menor font-semibold">{registro.evento.titulo}</p>
                  <p className="text-micro text-texto-tenue">
                    {fechaLarga(registro.evento.inicioEn)}
                  </p>
                </div>
                {registro.asistio ? (
                  <Insignia tono="verde">Asistencia registrada</Insignia>
                ) : (
                  <Insignia tono="neutro">Sin asistencia registrada</Insignia>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
