import type { GaleriaAdmin, MedioAdmin } from '@plataforma/types';
import { notFound } from 'next/navigation';
import { Tarjeta, TarjetaCuerpo } from '@plataforma/ui';
import { quitarItemGaleria } from '../../../../acciones/panel';
import { AccionesEstado } from '../../../../componentes/panel/acciones-estado';
import { BotonEnvio } from '../../../../componentes/panel/boton-envio';
import { EncabezadoPanel } from '../../../../componentes/panel/encabezado';
import {
  FormularioGaleria,
  FormularioItemGaleria,
} from '../../../../componentes/panel/formulario-galeria';
import { InsigniaEstado } from '../../../../componentes/panel/insignia-estado';
import { exigirPanel, listarPanel, obtenerPanel } from '../../../../lib/panel';

/**
 * Edicion de una galeria y de los archivos que la componen.
 *
 * El orden de los archivos se escribe a mano (un numero por archivo) en vez de
 * arrastrarlos: arrastrar necesita JavaScript, teclado alternativo y anuncios
 * para lectores de pantalla, y aqui se reordena una serie de fotos cada varios
 * meses. El numero funciona siempre.
 */
export default async function PaginaEditarGaleria({ params }: { params: Promise<{ id: string }> }) {
  await exigirPanel();
  const { id } = await params;

  const [galeria, medios] = await Promise.all([
    obtenerPanel<GaleriaAdmin>(`/galerias/admin/${id}`),
    listarPanel<MedioAdmin>('/medios', { limite: 100 }),
  ]);

  if (!galeria) notFound();

  const items = galeria.items ?? [];

  return (
    <>
      <EncabezadoPanel
        titulo="Editar galería"
        descripcion={`Dirección en el sitio: /galeria/${galeria.slug}`}
        acciones={<AccionesEstado seccion="galerias" id={galeria.id} estado={galeria.estado} />}
      />

      <div className="flex flex-wrap items-center gap-3">
        <InsigniaEstado estado={galeria.estado} />
      </div>

      <FormularioGaleria galeria={galeria} />

      <section className="flex flex-col gap-4">
        <h2 className="text-titulo-3 font-extrabold">Archivos de la galería</h2>

        {items.length === 0 ? (
          <p className="text-texto-suave">Todavía no hay archivos en esta galería.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {items.map((item) => (
              <li
                key={item.id}
                className="border-borde rounded-media flex flex-wrap items-center justify-between gap-3 border p-4"
              >
                <div className="flex flex-col">
                  <span className="font-semibold">{item.titulo ?? item.medio.alt}</span>
                  <span className="text-micro text-texto-tenue">
                    Orden {item.orden} · {item.medio.alt}
                  </span>
                </div>

                <form action={quitarItemGaleria}>
                  <input type="hidden" name="id" value={galeria.id} />
                  <input type="hidden" name="itemId" value={item.id} />
                  <BotonEnvio variante="fantasma" tamano="pequeno" etiqueta="Quitar" />
                </form>
              </li>
            ))}
          </ul>
        )}

        <Tarjeta>
          <TarjetaCuerpo className="gap-5">
            <h3 className="text-titulo-4 font-bold">Agregar un archivo</h3>
            <FormularioItemGaleria galeriaId={galeria.id} medios={medios.datos} />
          </TarjetaCuerpo>
        </Tarjeta>
      </section>
    </>
  );
}
