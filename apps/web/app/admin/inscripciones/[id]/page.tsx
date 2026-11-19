import type { FormularioInscripcion, InscripcionDetalle } from '@plataforma/types';
import { NOMBRE_ESTADO_INSCRIPCION } from '@plataforma/types';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Alerta, Insignia, Tarjeta, TarjetaCuerpo } from '@plataforma/ui';
import { EncabezadoPanel } from '../../../../componentes/panel/encabezado';
import { RevisionInscripcion } from '../../../../componentes/panel/revision-inscripcion';
import { fechaCorta } from '../../../../lib/formato';
import { exigirAdmin, obtenerPanel } from '../../../../lib/panel';

/**
 * Detalle de una inscripcion.
 *
 * Las etiquetas de las preguntas se toman del esquema que viene con la propia
 * inscripcion, no del cuestionario vigente: si las preguntas cambiaron, hay que
 * leer la respuesta con la pregunta que esa persona respondio.
 */
export default async function PaginaInscripcion({ params }: { params: Promise<{ id: string }> }) {
  await exigirAdmin();
  const { id } = await params;

  const inscripcion = await obtenerPanel<InscripcionDetalle>(`/inscripciones/admin/${id}`);
  if (!inscripcion) notFound();

  const esquema = inscripcion.formulario.esquema as FormularioInscripcion['esquema'] | null;
  const etiquetas = Object.fromEntries(
    (esquema?.pasos ?? []).flatMap((paso) =>
      paso.campos.map((campo) => [campo.id, campo.etiqueta]),
    ),
  );

  return (
    <>
      <EncabezadoPanel
        titulo="Inscripción"
        descripcion={`Convocatoria ${inscripcion.convocatoria} · recibida el ${fechaCorta(inscripcion.creadoEn)}`}
      />

      <div className="flex flex-wrap items-center gap-3">
        <Insignia tono="azul">{NOMBRE_ESTADO_INSCRIPCION[inscripcion.estado]}</Insignia>
        <Insignia>Cuestionario versión {inscripcion.formulario.version}</Insignia>
        {inscripcion.canal && <Insignia>Llegó por: {inscripcion.canal}</Insignia>}
        <Link
          href="/admin/inscripciones"
          className="text-menor text-azul font-semibold underline underline-offset-4"
        >
          Volver a la bandeja
        </Link>
      </div>

      {!inscripcion.autorizaDatos && (
        <Alerta tono="atencion" titulo="Sin autorización registrada">
          Esta inscripción no tiene marcada la autorización de tratamiento de datos. No la uses para
          contactar a la persona.
        </Alerta>
      )}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section className="flex flex-col gap-4">
          <h2 className="text-titulo-3 font-extrabold">Respuestas</h2>

          <Tarjeta>
            <TarjetaCuerpo>
              <dl className="grid gap-4 sm:grid-cols-2">
                {Object.entries(inscripcion.respuestas).map(([clave, valor]) => (
                  <div key={clave} className="flex flex-col">
                    <dt className="text-micro text-texto-tenue font-semibold tracking-wide uppercase">
                      {etiquetas[clave] ?? clave}
                    </dt>
                    <dd className="text-menor font-semibold break-words">
                      {typeof valor === 'boolean' ? (valor ? 'Sí' : 'No') : String(valor)}
                    </dd>
                  </div>
                ))}
              </dl>
            </TarjetaCuerpo>
          </Tarjeta>

          {inscripcion.aspirante && (
            <Tarjeta>
              <TarjetaCuerpo className="gap-2">
                <h3 className="text-titulo-4 font-bold">Cuenta asociada</h3>
                <p className="text-menor">
                  {inscripcion.aspirante.nombre} {inscripcion.aspirante.apellido ?? ''} ·{' '}
                  {inscripcion.aspirante.email}
                </p>
                <p className="text-micro text-texto-tenue">
                  Esta persona ve el estado de su inscripción en su portal.
                </p>
              </TarjetaCuerpo>
            </Tarjeta>
          )}
        </section>

        <aside className="flex flex-col gap-4">
          <h2 className="text-titulo-3 font-extrabold">Revisión</h2>
          <Tarjeta>
            <TarjetaCuerpo>
              <RevisionInscripcion
                id={inscripcion.id}
                estadoActual={inscripcion.estado}
                notas={inscripcion.notasInternas}
              />
            </TarjetaCuerpo>
          </Tarjeta>
        </aside>
      </div>
    </>
  );
}
