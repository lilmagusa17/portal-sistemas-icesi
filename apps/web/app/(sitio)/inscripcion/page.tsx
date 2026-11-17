import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Alerta,
  Contenedor,
  IconoCalendario,
  Tarjeta,
  TarjetaCuerpo,
  cn,
  variantesBoton,
} from '@plataforma/ui';
import { CabeceraPagina } from '../../../componentes/cabecera-pagina';
import { FormularioInscripcion } from '../../../componentes/formulario-inscripcion';
import { formularioInscripcion, misInscripciones } from '../../../lib/inscripciones';
import { sesionActual } from '../../../lib/sesion';

export const metadata: Metadata = {
  title: 'Inscripción',
  description:
    'Responde el cuestionario de inscripción al programa de Ingeniería de Sistemas de la Universidad Icesi y recibe información de admisiones.',
};

/** Depende de la sesion y del estado de la convocatoria. */
export const dynamic = 'force-dynamic';

export default async function PaginaInscripcion({
  searchParams,
}: {
  searchParams: Promise<{ canal?: string }>;
}) {
  const [perfil, formulario, { canal }] = await Promise.all([
    sesionActual(),
    formularioInscripcion(),
    searchParams,
  ]);

  // Si ya hay una inscripcion para esta convocatoria no se ofrece el
  // formulario: la API la rechazaria por duplicada y la persona se llevaria un
  // error en vez de una respuesta util.
  const propias = perfil ? await misInscripciones() : [];
  const yaInscrito = formulario
    ? propias.find((propia) => propia.convocatoria === formulario.convocatoria)
    : undefined;

  return (
    <>
      <CabeceraPagina
        antetitulo="Admisiones"
        titulo="Inscríbete al programa"
        descripcion={
          formulario
            ? `Déjanos tus datos y admisiones te acompaña en el proceso de la convocatoria ${formulario.convocatoria}. Toma unos tres minutos.`
            : 'Déjanos tus datos y admisiones te acompaña en el proceso.'
        }
        migas={[{ href: '/inscripcion', etiqueta: 'Inscripción' }]}
      />

      <Contenedor className="grid gap-10 py-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] sm:py-16">
        <div className="flex flex-col gap-6">
          {!formulario && (
            <Alerta tono="atencion" titulo="El cuestionario no está disponible">
              No pudimos cargar las preguntas en este momento. Escríbenos a{' '}
              <a
                href="mailto:ingenieriadesistemas@icesi.edu.co"
                className="text-azul font-semibold underline underline-offset-2"
              >
                ingenieriadesistemas@icesi.edu.co
              </a>{' '}
              y te inscribimos nosotros.
            </Alerta>
          )}

          {formulario && yaInscrito && (
            <Alerta tono="exito" titulo="Ya tenemos tu inscripción">
              Registramos tu inscripción para la convocatoria {formulario.convocatoria}. Puedes ver
              su estado en{' '}
              <Link
                href="/aspirante"
                className="text-azul font-semibold underline underline-offset-2"
              >
                tu cuenta
              </Link>
              .
            </Alerta>
          )}

          {formulario && !yaInscrito && !formulario.abierta && (
            <Alerta tono="atencion" titulo="Inscripciones cerradas">
              {formulario.mensajeCierre ??
                'Las inscripciones para esta convocatoria están cerradas por ahora.'}
            </Alerta>
          )}

          {formulario && !yaInscrito && formulario.abierta && (
            <Tarjeta>
              <TarjetaCuerpo className="gap-6 sm:p-8">
                <div className="flex flex-col gap-2">
                  <h2 className="text-titulo-3 font-extrabold">{formulario.titulo}</h2>
                  {formulario.descripcion && (
                    <p className="text-texto-suave">{formulario.descripcion}</p>
                  )}
                </div>

                <FormularioInscripcion
                  pasos={formulario.esquema.pasos}
                  version={formulario.version}
                  canal={canal}
                  prellenado={
                    perfil
                      ? {
                          nombre: perfil.nombre,
                          apellido: perfil.apellido ?? '',
                          email: perfil.email,
                        }
                      : {}
                  }
                />
              </TarjetaCuerpo>
            </Tarjeta>
          )}
        </div>

        <aside className="flex flex-col gap-4">
          <Tarjeta>
            <TarjetaCuerpo className="gap-3">
              <h2 className="text-titulo-4 font-bold">Qué pasa después</h2>
              <ol className="text-menor text-texto-suave flex flex-col gap-3">
                <li>
                  <span className="text-texto font-semibold">1. Recibimos tus datos.</span> Te llega
                  un correo de confirmación.
                </li>
                <li>
                  <span className="text-texto font-semibold">2. Admisiones te contacta.</span> Para
                  resolver dudas y contarte las fechas.
                </li>
                <li>
                  <span className="text-texto font-semibold">3. Sigues el proceso.</span> El trámite
                  formal de admisión lo hace la Universidad.
                </li>
              </ol>
            </TarjetaCuerpo>
          </Tarjeta>

          {!perfil && (
            <Tarjeta>
              <TarjetaCuerpo className="gap-3">
                <h2 className="text-titulo-4 font-bold">¿Prefieres una cuenta?</h2>
                <p className="text-menor text-texto-suave">
                  Con una cuenta tu inscripción queda guardada a tu nombre y puedes volver a ver su
                  estado cuando quieras.
                </p>
                <Link
                  href="/registro"
                  className={cn(variantesBoton({ variante: 'secundario' }), 'self-start')}
                >
                  Crear mi cuenta
                </Link>
              </TarjetaCuerpo>
            </Tarjeta>
          )}

          <Tarjeta>
            <TarjetaCuerpo className="gap-3">
              <h2 className="text-titulo-4 flex items-center gap-2 font-bold">
                <IconoCalendario className="text-azul size-5" aria-hidden="true" />
                Conócenos antes
              </h2>
              <p className="text-menor text-texto-suave">
                Si quieres ver el campus y hablar con profesores, revisa la agenda de eventos
                abiertos del programa.
              </p>
              <Link
                href="/eventos"
                className={cn(variantesBoton({ variante: 'fantasma' }), 'self-start')}
              >
                Ver eventos
              </Link>
            </TarjetaCuerpo>
          </Tarjeta>
        </aside>
      </Contenedor>
    </>
  );
}
