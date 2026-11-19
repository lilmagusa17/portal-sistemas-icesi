import type { MedioAdmin, NovedadAdmin } from '@plataforma/types';
import { leerBloques } from '@plataforma/types';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Insignia, Tarjeta, TarjetaCuerpo } from '@plataforma/ui';
import { BloquesContenido } from '../../../../componentes/bloques-contenido';
import { AccionesEstado } from '../../../../componentes/panel/acciones-estado';
import { EncabezadoPanel } from '../../../../componentes/panel/encabezado';
import { FormularioNovedad } from '../../../../componentes/panel/formulario-novedad';
import { InsigniaEstado } from '../../../../componentes/panel/insignia-estado';
import { fechaCorta } from '../../../../lib/formato';
import { exigirPanel, listarPanel, obtenerPanel } from '../../../../lib/panel';

/**
 * Edicion de una novedad, con su previsualizacion.
 *
 * La previsualizacion se dibuja aqui, con el mismo componente que usa el sitio,
 * en vez de exponer una direccion publica para borradores: una URL de
 * previsualizacion es una puerta mas que hay que proteger y que los buscadores
 * acaban encontrando.
 */
export default async function PaginaEditarNovedad({ params }: { params: Promise<{ id: string }> }) {
  await exigirPanel();
  const { id } = await params;

  const [novedad, medios] = await Promise.all([
    obtenerPanel<NovedadAdmin>(`/novedades/admin/${id}`),
    listarPanel<MedioAdmin>('/medios', { limite: 100 }),
  ]);

  if (!novedad) notFound();

  const bloques = leerBloques(novedad.cuerpo);

  return (
    <>
      <EncabezadoPanel
        titulo="Editar novedad"
        descripcion={`Creada el ${fechaCorta(novedad.creadoEn)}. Dirección en el sitio: /novedades/${novedad.slug}`}
        acciones={<AccionesEstado seccion="novedades" id={novedad.id} estado={novedad.estado} />}
      />

      <div className="flex flex-wrap items-center gap-3">
        <InsigniaEstado estado={novedad.estado} />
        {novedad.publicadoEn && <Insignia>Publicada el {fechaCorta(novedad.publicadoEn)}</Insignia>}
        {novedad.estado === 'PUBLICADO' && (
          <Link
            href={`/novedades/${novedad.slug}`}
            className="text-menor text-azul font-semibold underline underline-offset-4"
          >
            Verla en el sitio
          </Link>
        )}
      </div>

      <FormularioNovedad novedad={novedad} bloques={bloques} medios={medios.datos} />

      <section className="flex flex-col gap-4">
        <h2 className="text-titulo-3 font-extrabold">Previsualización</h2>
        <p className="text-menor text-texto-suave">
          Así se ve el cuerpo guardado. Para actualizarla, guarda los cambios.
        </p>
        <Tarjeta>
          <TarjetaCuerpo>
            {bloques.length === 0 ? (
              <p className="text-texto-suave">Todavía no hay contenido guardado.</p>
            ) : (
              <BloquesContenido contenido={novedad.cuerpo} />
            )}
          </TarjetaCuerpo>
        </Tarjeta>
      </section>
    </>
  );
}
