import type { InscripcionPropia, RegistroEventoPropio } from '@plataforma/types';
import {
  DETALLE_ESTADO_INSCRIPCION,
  NOMBRE_ESTADO_INSCRIPCION,
  NOMBRE_MODALIDAD,
} from '@plataforma/types';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  Alerta,
  Contenedor,
  IconoCalendario,
  Insignia,
  Tarjeta,
  TarjetaCuerpo,
  cn,
  variantesBoton,
} from '@plataforma/ui';
import { BotonSalir } from '../../../componentes/boton-salir';
import { CabeceraPagina } from '../../../componentes/cabecera-pagina';
import { EstadoVacio } from '../../../componentes/estado-vacio';
import { fechaCorta, franjaEvento } from '../../../lib/formato';
import { formularioInscripcion, misInscripciones } from '../../../lib/inscripciones';
import { llamarApi, sesionActual } from '../../../lib/sesion';

export const metadata: Metadata = {
  title: 'Mi cuenta',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

/** Insignia por estado: solo "no continúa" se pinta en tono de atencion. */
const TONO_ESTADO = {
  NUEVA: 'neutro',
  EN_REVISION: 'neutro',
  CONTACTADA: 'morado',
  ADMITIDA: 'verde',
  DESCARTADA: 'naranja',
} as const;

function Inscripcion({
  inscripcion,
  etiquetas,
}: {
  inscripcion: InscripcionPropia;
  /** id de campo -> pregunta, para no mostrar identificadores crudos. */
  etiquetas: Record<string, string>;
}) {
  return (
    <Tarjeta>
      <TarjetaCuerpo className="gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h3 className="text-titulo-4 font-bold">Convocatoria {inscripcion.convocatoria}</h3>
            <p className="text-menor text-texto-tenue">
              Enviada el {fechaCorta(inscripcion.creadoEn)}
            </p>
          </div>
          <Insignia tono={TONO_ESTADO[inscripcion.estado]}>
            {NOMBRE_ESTADO_INSCRIPCION[inscripcion.estado]}
          </Insignia>
        </div>

        <p className="text-menor text-texto-suave">
          {DETALLE_ESTADO_INSCRIPCION[inscripcion.estado]}
        </p>

        <dl className="border-borde grid gap-3 border-t pt-4 sm:grid-cols-2">
          {Object.entries(inscripcion.respuestas)
            // La autorizacion no es una respuesta que valga la pena mostrar.
            .filter(([clave]) => clave !== 'autorizaDatos')
            .map(([clave, valor]) => (
              <div key={clave} className="flex flex-col">
                <dt className="text-micro text-texto-tenue font-semibold tracking-wide uppercase">
                  {etiquetas[clave] ?? clave}
                </dt>
                <dd className="text-menor font-semibold">{String(valor)}</dd>
              </div>
            ))}
        </dl>
      </TarjetaCuerpo>
    </Tarjeta>
  );
}

export default async function PaginaAspirante() {
  const perfil = await sesionActual();
  if (!perfil) redirect('/ingreso');

  const [inscripciones, registros, formulario] = await Promise.all([
    misInscripciones(),
    llamarApi<RegistroEventoPropio[]>('/eventos/mis-registros').then((r) => r.datos ?? []),
    formularioInscripcion(),
  ]);

  // Las preguntas viven en el formulario, no en la inscripcion: se arma el mapa
  // de etiquetas con el esquema vigente y, si la inscripcion es de una version
  // anterior, se muestra el id tal cual antes que una pregunta equivocada.
  const etiquetas = Object.fromEntries(
    (formulario?.esquema.pasos ?? []).flatMap((paso) =>
      paso.campos.map((campo) => [campo.id, campo.etiqueta]),
    ),
  );

  const ahora = Date.now();
  const esProximo = (registro: RegistroEventoPropio) =>
    new Date(registro.evento.inicioEn).getTime() >= ahora;

  const proximos = registros.filter(esProximo);
  const pasados = registros.filter((registro) => !esProximo(registro));

  return (
    <>
      <CabeceraPagina
        antetitulo="Mi cuenta"
        titulo={`Hola, ${perfil.nombre}`}
        descripcion="Aquí está el estado de tu inscripción y los eventos a los que te registraste."
        acciones={<BotonSalir />}
      />

      <Contenedor className="grid gap-10 py-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] sm:py-16">
        <div className="flex flex-col gap-10">
          <section className="flex flex-col gap-5">
            <h2 className="text-titulo-3 font-extrabold">Mi inscripción</h2>

            {inscripciones.length === 0 ? (
              <EstadoVacio
                titulo="Todavía no te has inscrito"
                descripcion="Responde el cuestionario y admisiones te contacta para acompañarte en el proceso."
                accion={
                  <Link href="/inscripcion" className={cn(variantesBoton())}>
                    Responder el cuestionario
                  </Link>
                }
              />
            ) : (
              <div className="flex flex-col gap-4">
                {inscripciones.map((inscripcion) => (
                  <Inscripcion
                    key={inscripcion.id}
                    inscripcion={inscripcion}
                    etiquetas={
                      inscripcion.formulario.version === formulario?.version ? etiquetas : {}
                    }
                  />
                ))}
              </div>
            )}
          </section>

          <section className="flex flex-col gap-5">
            <h2 className="text-titulo-3 font-extrabold">Mis eventos</h2>

            {proximos.length === 0 && pasados.length === 0 ? (
              <EstadoVacio
                titulo="Sin eventos por ahora"
                descripcion="Cuando te registres a una visita o a una charla del programa, aparecerá aquí."
                accion={
                  <Link href="/eventos" className={cn(variantesBoton({ variante: 'secundario' }))}>
                    Ver la agenda
                  </Link>
                }
              />
            ) : (
              <ul className="flex flex-col gap-3">
                {[...proximos, ...pasados].map((registro) => {
                  const proximo = esProximo(registro);

                  return (
                    <li key={registro.id}>
                      <Tarjeta>
                        <TarjetaCuerpo className="gap-2">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <h3 className="font-bold">
                              <Link
                                href={`/eventos/${registro.evento.slug}`}
                                className="underline-offset-4 hover:underline"
                              >
                                {registro.evento.titulo}
                              </Link>
                            </h3>
                            <Insignia tono={proximo ? 'morado' : 'neutro'}>
                              {proximo ? 'Próximo' : 'Realizado'}
                            </Insignia>
                          </div>
                          <p className="text-menor text-texto-suave flex items-center gap-2">
                            <IconoCalendario className="size-4 shrink-0" aria-hidden="true" />
                            {franjaEvento(registro.evento.inicioEn, registro.evento.finEn)}
                          </p>
                          <p className="text-menor text-texto-tenue">
                            {NOMBRE_MODALIDAD[registro.evento.modalidad]}
                            {registro.evento.lugar ? ` · ${registro.evento.lugar}` : ''}
                          </p>
                        </TarjetaCuerpo>
                      </Tarjeta>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-4">
          <Tarjeta>
            <TarjetaCuerpo className="gap-3">
              <h2 className="text-titulo-4 font-bold">Tus datos</h2>
              <dl className="flex flex-col gap-3">
                <div className="flex flex-col">
                  <dt className="text-micro text-texto-tenue font-semibold tracking-wide uppercase">
                    Nombre
                  </dt>
                  <dd className="text-menor font-semibold">
                    {perfil.nombre} {perfil.apellido ?? ''}
                  </dd>
                </div>
                <div className="flex flex-col">
                  <dt className="text-micro text-texto-tenue font-semibold tracking-wide uppercase">
                    Correo
                  </dt>
                  <dd className="text-menor font-semibold break-all">{perfil.email}</dd>
                </div>
              </dl>

              {!perfil.emailVerificado && (
                <Alerta tono="atencion" titulo="Confirma tu correo">
                  Te enviamos un enlace cuando creaste la cuenta. Si no lo encuentras, escríbenos y
                  lo reenviamos.
                </Alerta>
              )}
            </TarjetaCuerpo>
          </Tarjeta>

          <Tarjeta>
            <TarjetaCuerpo className="gap-3">
              <h2 className="text-titulo-4 font-bold">¿Necesitas ayuda?</h2>
              <p className="text-menor text-texto-suave">
                Escríbenos y el equipo del programa te responde.
              </p>
              <Link
                href="/contacto"
                className={cn(variantesBoton({ variante: 'fantasma' }), 'self-start')}
              >
                Ver datos de contacto
              </Link>
            </TarjetaCuerpo>
          </Tarjeta>
        </aside>
      </Contenedor>
    </>
  );
}
