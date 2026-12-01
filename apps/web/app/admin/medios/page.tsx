import type { MedioAdmin } from '@plataforma/types';
import { Alerta, Tarjeta, TarjetaCuerpo } from '@plataforma/ui';
import { EncabezadoPanel } from '../../../componentes/panel/encabezado';
import { FilaMedio, FormularioMedio } from '../../../componentes/panel/medios';
import { SubidaMedio } from '../../../componentes/panel/subida-medio';
import { Paginador } from '../../../componentes/paginador';
import { permisoDeSubida } from '../../../acciones/panel';
import { exigirPanel, listarPanel, numeroDePagina } from '../../../lib/panel';

/**
 * Biblioteca de medios.
 *
 * Dos formas de que entre un archivo, y cual se ve depende del despliegue:
 *
 * - **Subir.** Solo si el servidor tiene Cloudinary configurado. El archivo va
 *   del navegador a Cloudinary; la API solo firma la subida y guarda la ficha.
 * - **Registrar por URL.** Siempre. Es como entraron las fotos que el programa
 *   entrego en disco, que se sirven desde `/medios`, y es la salida si algun
 *   dia se cambia de proveedor de archivos.
 */
export default async function PaginaMediosPanel({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string }>;
}) {
  await exigirPanel();
  const { pagina } = await searchParams;

  const [listado, permiso] = await Promise.all([
    listarPanel<MedioAdmin>('/medios', { pagina: numeroDePagina(pagina), limite: 20 }),
    permisoDeSubida(),
  ]);

  return (
    <>
      <EncabezadoPanel
        titulo="Biblioteca"
        descripcion="Imágenes y videos disponibles para portadas y galerías."
      />

      {permiso.habilitada ? (
        <Tarjeta>
          <TarjetaCuerpo className="gap-5">
            <h2 className="text-titulo-4 font-bold">Subir un archivo</h2>
            <SubidaMedio />
          </TarjetaCuerpo>
        </Tarjeta>
      ) : (
        <Alerta tono="informacion" titulo="La subida directa no está configurada">
          Este servidor no tiene las claves de Cloudinary, así que por ahora solo se registran
          archivos que ya estén alojados y accesibles por una dirección.
        </Alerta>
      )}

      <Tarjeta>
        <TarjetaCuerpo className="gap-5">
          <h2 className="text-titulo-4 font-bold">Registrar un archivo ya alojado</h2>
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
