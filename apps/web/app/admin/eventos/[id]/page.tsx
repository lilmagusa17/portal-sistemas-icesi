import type { EventoAdmin, MedioAdmin, RegistroEventoAdmin } from '@plataforma/types';
import { leerBloques } from '@plataforma/types';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Insignia } from '@plataforma/ui';
import { AccionesEstado } from '../../../../componentes/panel/acciones-estado';
import { EncabezadoPanel } from '../../../../componentes/panel/encabezado';
import { FormularioEvento } from '../../../../componentes/panel/formulario-evento';
import { InsigniaEstado } from '../../../../componentes/panel/insignia-estado';
import { Celda, Fila, Tabla } from '../../../../componentes/panel/tabla';
import { fechaCorta, franjaEvento } from '../../../../lib/formato';
import { exigirPanel, listarPanel, obtenerPanel } from '../../../../lib/panel';

/**
 * Edicion de un evento y lista de quienes se registraron.
 *
 * Los registros se muestran aqui y no en una pantalla aparte porque es la
 * pregunta que se hace junto al evento: cuantos van y quienes son. Hay dos
 * clases de registro —con cuenta y como invitado— y la tabla lo dice: la
 * autorizacion de datos de un invitado se guardo en el momento del registro.
 */
export default async function PaginaEditarEvento({ params }: { params: Promise<{ id: string }> }) {
  await exigirPanel();
  const { id } = await params;

  const [evento, medios, registros] = await Promise.all([
    obtenerPanel<EventoAdmin>(`/eventos/admin/${id}`),
    listarPanel<MedioAdmin>('/medios', { limite: 100 }),
    listarPanel<RegistroEventoAdmin>(`/eventos/admin/${id}/registros`, { limite: 100 }),
  ]);

  if (!evento) notFound();

  return (
    <>
      <EncabezadoPanel
        titulo="Editar evento"
        descripcion={`Dirección en el sitio: /eventos/${evento.slug}`}
        acciones={<AccionesEstado seccion="eventos" id={evento.id} estado={evento.estado} />}
      />

      <div className="flex flex-wrap items-center gap-3">
        <InsigniaEstado estado={evento.estado} />
        <Insignia>{franjaEvento(evento.inicioEn, evento.finEn)}</Insignia>
        <Insignia tono={evento.cupo && registros.meta.total >= evento.cupo ? 'naranja' : 'neutro'}>
          {registros.meta.total} registrados{evento.cupo ? ` de ${evento.cupo}` : ''}
        </Insignia>
        {evento.estado === 'PUBLICADO' && (
          <Link
            href={`/eventos/${evento.slug}`}
            className="text-menor text-azul font-semibold underline underline-offset-4"
          >
            Verlo en el sitio
          </Link>
        )}
      </div>

      <FormularioEvento
        evento={evento}
        bloques={leerBloques(evento.descripcion)}
        medios={medios.datos}
      />

      <section className="flex flex-col gap-4">
        <h2 className="text-titulo-3 font-extrabold">Registros</h2>

        {registros.datos.length === 0 ? (
          <p className="text-texto-suave">Todavía nadie se ha registrado.</p>
        ) : (
          <Tabla cabeceras={['Persona', 'Correo', 'Teléfono', 'Tipo', 'Registro']}>
            {registros.datos.map((registro) => (
              <Fila key={registro.id}>
                <Celda>{registro.usuario?.nombre ?? registro.nombreInvitado ?? 'Sin nombre'}</Celda>
                <Celda>{registro.usuario?.email ?? registro.emailInvitado ?? '—'}</Celda>
                <Celda>{registro.telefonoInvitado ?? '—'}</Celda>
                <Celda ancho="estrecha">
                  <Insignia tono={registro.usuario ? 'azul' : 'neutro'}>
                    {registro.usuario ? 'Con cuenta' : 'Invitado'}
                  </Insignia>
                </Celda>
                <Celda ancho="estrecha">{fechaCorta(registro.creadoEn)}</Celda>
              </Fila>
            ))}
          </Tabla>
        )}

        {registros.meta.total > registros.datos.length && (
          <p className="text-menor text-texto-suave">
            Se muestran los primeros {registros.datos.length} de {registros.meta.total}.
          </p>
        )}
      </section>
    </>
  );
}
