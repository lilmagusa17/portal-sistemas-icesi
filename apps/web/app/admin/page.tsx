import type {
  EventoAdmin,
  GaleriaAdmin,
  InscripcionAdmin,
  NovedadAdmin,
  PaginaAdmin,
  ResumenInscripciones,
} from '@plataforma/types';
import { NOMBRE_ESTADO_INSCRIPCION } from '@plataforma/types';
import Link from 'next/link';
import { Tarjeta, TarjetaCuerpo, cn, variantesBoton } from '@plataforma/ui';
import { EncabezadoPanel } from '../../componentes/panel/encabezado';
import { InsigniaEstado } from '../../componentes/panel/insignia-estado';
import { fechaCorta, franjaEvento } from '../../lib/formato';
import { exigirPanel, listarPanel, obtenerPanel } from '../../lib/panel';

/**
 * Tablero del panel.
 *
 * Responde tres preguntas y nada mas: cuantas inscripciones hay y en que
 * estado, que falta publicar, y que viene en la agenda. Cada cifra es un enlace
 * a la pantalla donde se actua sobre ella; un tablero que solo informa obliga a
 * buscar la seccion a mano.
 *
 * Un editor no ve las cifras de admisiones: la API se las niega (son de rol
 * administrador) y pedirlas solo para dibujar un cero seria mentir.
 */

/**
 * Lunes de la semana de una fecha, en hora de Cali.
 *
 * Se corre el instante cinco horas antes de calcular el dia: una inscripcion
 * enviada un domingo a las 20:00 de Cali es lunes en UTC, y contarla en la
 * semana siguiente desplazaria toda la serie.
 */
function lunesDe(iso: string): string {
  const fecha = new Date(new Date(iso).getTime() - 5 * 60 * 60 * 1000);
  const dia = fecha.getUTCDay();
  const desplazamiento = (dia + 6) % 7;
  fecha.setUTCDate(fecha.getUTCDate() - desplazamiento);
  return fecha.toISOString().slice(0, 10);
}

function Cifra({
  valor,
  etiqueta,
  detalle,
  href,
}: {
  valor: number | string;
  etiqueta: string;
  detalle?: string;
  href: Parameters<typeof Link>[0]['href'];
}) {
  return (
    <Link
      href={href}
      className="border-borde rounded-media hover:border-azul focus-visible:outline-azul flex flex-col gap-1 border p-5 transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2"
    >
      <span className="text-titulo-2 leading-none font-extrabold">{valor}</span>
      <span className="text-menor font-semibold">{etiqueta}</span>
      {detalle && <span className="text-micro text-texto-tenue">{detalle}</span>}
    </Link>
  );
}

export default async function PaginaTablero() {
  const perfil = await exigirPanel();
  const esAdmin = perfil.rol === 'ADMIN';

  const [borradores, eventos, paginas, galerias, resumen, inscripciones] = await Promise.all([
    listarPanel<NovedadAdmin>('/novedades/admin', { estado: 'BORRADOR', limite: 5 }),
    listarPanel<EventoAdmin>('/eventos', { limite: 5 }),
    listarPanel<PaginaAdmin>('/paginas/admin', { estado: 'BORRADOR', limite: 5 }),
    listarPanel<GaleriaAdmin>('/galerias/admin', { estado: 'BORRADOR', limite: 5 }),
    esAdmin ? obtenerPanel<ResumenInscripciones>('/inscripciones/admin/resumen') : null,
    esAdmin
      ? // Cien filas alcanzan para la serie semanal y las ultimas recibidas sin
        // pedir la bandeja entera en cada carga del tablero.
        listarPanel<InscripcionAdmin>('/inscripciones/admin', { limite: 100 })
      : null,
  ]);

  const sinPublicar = borradores.meta.total + paginas.meta.total + galerias.meta.total;

  const porSemana = (() => {
    if (!inscripciones) return [];

    const cuentas = new Map<string, number>();
    for (const inscripcion of inscripciones.datos) {
      const semana = lunesDe(inscripcion.creadoEn);
      cuentas.set(semana, (cuentas.get(semana) ?? 0) + 1);
    }

    return [...cuentas.entries()]
      .sort((a, b) => (a[0] < b[0] ? 1 : -1))
      .slice(0, 6)
      .reverse();
  })();

  const maximo = Math.max(1, ...porSemana.map(([, cuenta]) => cuenta));

  return (
    <>
      <EncabezadoPanel
        titulo={`Hola, ${perfil.nombre}`}
        descripcion="Lo que pasa en el sitio y lo que está esperando una decisión."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {esAdmin && (
          <>
            <Cifra
              valor={resumen?.total ?? 0}
              etiqueta="Inscripciones"
              detalle="Todas las convocatorias"
              href="/admin/inscripciones"
            />
            <Cifra
              valor={resumen?.porEstado.NUEVA ?? 0}
              etiqueta="Sin revisar"
              detalle="Esperan a admisiones"
              href="/admin/inscripciones?estado=NUEVA"
            />
          </>
        )}
        <Cifra
          valor={sinPublicar}
          etiqueta="Sin publicar"
          detalle="Novedades, páginas y galerías"
          href="/admin/novedades?estado=BORRADOR"
        />
        <Cifra
          valor={eventos.meta.total}
          etiqueta="Eventos en agenda"
          detalle="Publicados y por venir"
          href="/admin/eventos"
        />
      </div>

      {esAdmin && (
        <section className="flex flex-col gap-4">
          <h2 className="text-titulo-3 font-extrabold">Inscripciones por semana</h2>

          {porSemana.length === 0 ? (
            <p className="text-texto-suave">Todavía no hay inscripciones registradas.</p>
          ) : (
            <Tarjeta>
              <TarjetaCuerpo className="gap-3">
                {porSemana.map(([semana, cuenta]) => (
                  <div key={semana} className="flex items-center gap-3">
                    <span className="text-micro text-texto-tenue w-28 shrink-0">
                      {fechaCorta(semana)}
                    </span>
                    {/* Barra proporcional, con el numero al lado: el ancho se lee
                        de un golpe y la cifra exacta no depende del color. */}
                    <span
                      className="bg-azul rounded-sutil h-4"
                      style={{ width: `${Math.round((cuenta / maximo) * 100)}%` }}
                      aria-hidden="true"
                    />
                    <span className="text-menor font-semibold">{cuenta}</span>
                  </div>
                ))}
              </TarjetaCuerpo>
            </Tarjeta>
          )}

          {resumen && (
            <dl className="grid gap-3 sm:grid-cols-5">
              {Object.entries(resumen.porEstado).map(([clave, cuenta]) => (
                <div key={clave} className="border-borde rounded-media flex flex-col border p-3">
                  <dt className="text-micro text-texto-tenue font-semibold tracking-wide uppercase">
                    {NOMBRE_ESTADO_INSCRIPCION[clave as keyof typeof NOMBRE_ESTADO_INSCRIPCION]}
                  </dt>
                  <dd className="text-titulo-4 font-extrabold">{cuenta}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>
      )}

      <div className="grid gap-8 lg:grid-cols-2">
        <section className="flex flex-col gap-4">
          <h2 className="text-titulo-3 font-extrabold">Esperando publicación</h2>

          {borradores.datos.length === 0 && paginas.datos.length === 0 ? (
            <p className="text-texto-suave">No hay borradores pendientes.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {borradores.datos.map((novedad) => (
                <li key={novedad.id} className="border-borde rounded-media border p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link
                      href={`/admin/novedades/${novedad.id}`}
                      className="font-semibold underline-offset-4 hover:underline"
                    >
                      {novedad.titulo}
                    </Link>
                    <InsigniaEstado estado={novedad.estado} />
                  </div>
                  <p className="text-micro text-texto-tenue">
                    Novedad · editada el {fechaCorta(novedad.actualizadoEn)}
                  </p>
                </li>
              ))}
              {paginas.datos.map((pagina) => (
                <li key={pagina.id} className="border-borde rounded-media border p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link
                      href={`/admin/paginas/${pagina.id}`}
                      className="font-semibold underline-offset-4 hover:underline"
                    >
                      {pagina.titulo}
                    </Link>
                    <InsigniaEstado estado={pagina.estado} />
                  </div>
                  <p className="text-micro text-texto-tenue">
                    Página · editada el {fechaCorta(pagina.actualizadoEn)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="text-titulo-3 font-extrabold">Próximos eventos</h2>

          {eventos.datos.length === 0 ? (
            <p className="text-texto-suave">No hay eventos publicados por venir.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {eventos.datos.map((evento) => (
                <li key={evento.id} className="border-borde rounded-media border p-4">
                  <Link
                    href={`/admin/eventos/${evento.id}`}
                    className="font-semibold underline-offset-4 hover:underline"
                  >
                    {evento.titulo}
                  </Link>
                  <p className="text-micro text-texto-tenue">
                    {franjaEvento(evento.inicioEn, evento.finEn)}
                  </p>
                  <p className="text-micro text-texto-tenue">
                    {evento._count?.registros ?? 0}
                    {(evento._count?.registros ?? 0) === 1 ? ' registrado' : ' registrados'}
                    {evento.cupo ? ` de ${evento.cupo}` : ''}
                  </p>
                </li>
              ))}
            </ul>
          )}

          <Link
            href="/admin/eventos/nuevo"
            className={cn(variantesBoton({ variante: 'secundario' }), 'self-start')}
          >
            Crear un evento
          </Link>
        </section>
      </div>

      {esAdmin && inscripciones && inscripciones.datos.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-titulo-3 font-extrabold">Últimas inscripciones</h2>
          <ul className="flex flex-col gap-3">
            {inscripciones.datos.slice(0, 5).map((inscripcion) => (
              <li
                key={inscripcion.id}
                className="border-borde rounded-media flex flex-wrap items-center justify-between gap-3 border p-4"
              >
                <div className="flex flex-col">
                  <Link
                    href={`/admin/inscripciones/${inscripcion.id}`}
                    className="font-semibold underline-offset-4 hover:underline"
                  >
                    {String(inscripcion.respuestas['nombre'] ?? 'Sin nombre')}{' '}
                    {String(inscripcion.respuestas['apellido'] ?? '')}
                  </Link>
                  <span className="text-micro text-texto-tenue">
                    {inscripcion.convocatoria} · {fechaCorta(inscripcion.creadoEn)}
                  </span>
                </div>
                <span className="text-menor font-semibold">
                  {NOMBRE_ESTADO_INSCRIPCION[inscripcion.estado]}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
