import type { PaginaAdmin } from '@plataforma/types';
import { leerBloques } from '@plataforma/types';
import { notFound } from 'next/navigation';
import { Tarjeta, TarjetaCuerpo } from '@plataforma/ui';
import { BloquesContenido } from '../../../../componentes/bloques-contenido';
import { AccionesEstado } from '../../../../componentes/panel/acciones-estado';
import { EncabezadoPanel } from '../../../../componentes/panel/encabezado';
import { FormularioPagina } from '../../../../componentes/panel/formulario-pagina';
import { InsigniaEstado } from '../../../../componentes/panel/insignia-estado';
import { exigirPanel, obtenerPanel } from '../../../../lib/panel';

export default async function PaginaEditarPagina({ params }: { params: Promise<{ id: string }> }) {
  await exigirPanel();
  const { id } = await params;

  const pagina = await obtenerPanel<PaginaAdmin>(`/paginas/admin/${id}`);
  if (!pagina) notFound();

  return (
    <>
      <EncabezadoPanel
        titulo="Editar página"
        descripcion={`Dirección en el sitio: /${pagina.slug}`}
        acciones={<AccionesEstado seccion="paginas" id={pagina.id} estado={pagina.estado} />}
      />

      <div className="flex flex-wrap items-center gap-3">
        <InsigniaEstado estado={pagina.estado} />
      </div>

      <FormularioPagina pagina={pagina} bloques={leerBloques(pagina.bloques)} />

      <section className="flex flex-col gap-4">
        <h2 className="text-titulo-3 font-extrabold">Previsualización</h2>
        <Tarjeta>
          <TarjetaCuerpo>
            {leerBloques(pagina.bloques).length === 0 ? (
              <p className="text-texto-suave">Todavía no hay contenido guardado.</p>
            ) : (
              <BloquesContenido contenido={pagina.bloques} />
            )}
          </TarjetaCuerpo>
        </Tarjeta>
      </section>
    </>
  );
}
