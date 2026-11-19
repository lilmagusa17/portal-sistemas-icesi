import type { MedioAdmin } from '@plataforma/types';
import { Alerta, Tarjeta, TarjetaCuerpo } from '@plataforma/ui';
import { EncabezadoPanel } from '../../../componentes/panel/encabezado';
import { FilaMedio, FormularioMedio } from '../../../componentes/panel/medios';
import { Paginador } from '../../../componentes/paginador';
import { exigirPanel, listarPanel, numeroDePagina } from '../../../lib/panel';

/**
 * Biblioteca de medios.
 *
 * Por ahora registra archivos ya alojados en otro lado: la subida firmada a
 * Cloudinary y el recorte son la Fase 9. Lo que resuelve hoy es que el panel
 * pueda elegir portadas e imagenes de galeria sin tocar la base a mano.
 */
export default async function PaginaMediosPanel({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string }>;
}) {
  await exigirPanel();
  const { pagina } = await searchParams;

  const listado = await listarPanel<MedioAdmin>('/medios', {
    pagina: numeroDePagina(pagina),
    limite: 20,
  });

  return (
    <>
      <EncabezadoPanel
        titulo="Biblioteca"
        descripcion="Imágenes y videos disponibles para portadas y galerías."
      />

      <Alerta tono="informacion" titulo="Todavía no se suben archivos desde aquí">
        Se registra un archivo que ya esté alojado y accesible por URL. La subida directa con
        recorte entra con la integración de medios.
      </Alerta>

      <Tarjeta>
        <TarjetaCuerpo className="gap-5">
          <h2 className="text-titulo-4 font-bold">Registrar un archivo</h2>
          <FormularioMedio />
        </TarjetaCuerpo>
      </Tarjeta>

      <section className="flex flex-col gap-4">
        <h2 className="text-titulo-3 font-extrabold">Archivos registrados</h2>

        {listado.datos.length === 0 ? (
          <p className="text-texto-suave">La biblioteca está vacía.</p>
        ) : (
          <div className="flex flex-col gap-4">
            {listado.datos.map((medio) => (
              <FilaMedio key={medio.id} medio={medio} />
            ))}
          </div>
        )}
      </section>

      <Paginador base="/admin/medios" meta={listado.meta} />
    </>
  );
}
