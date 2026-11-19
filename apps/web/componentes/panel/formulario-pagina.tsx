'use client';

import type { Bloque, PaginaAdmin } from '@plataforma/types';
import { useActionState } from 'react';
import { AreaTexto, Boton, Campo } from '@plataforma/ui';
import { guardarPagina } from '../../acciones/panel';
import { ESTADO_INICIAL_PANEL } from '../../acciones/estados';
import { EditorBloques } from './editor-bloques';
import { MensajesPanel } from './mensajes';

/**
 * Alta y edicion de una pagina fija.
 *
 * El slug se puede escribir al crear porque la direccion de una pagina fija es
 * parte del sitio (`/programa` lee la pagina con slug `programa`). Al editar se
 * deja cambiar, pero con la advertencia a la vista: cambiarlo rompe los enlaces
 * que ya existan.
 */
export function FormularioPagina({ pagina, bloques }: { pagina?: PaginaAdmin; bloques: Bloque[] }) {
  const [estado, accion, enviando] = useActionState(guardarPagina, ESTADO_INICIAL_PANEL);

  return (
    <form action={accion} className="flex flex-col gap-6">
      {pagina && <input type="hidden" name="id" value={pagina.id} />}

      <MensajesPanel estado={estado} />

      <Campo
        etiqueta="Título"
        name="titulo"
        required
        minLength={3}
        maxLength={160}
        defaultValue={pagina?.titulo ?? ''}
      />

      <Campo
        etiqueta="Dirección (slug)"
        name="slug"
        maxLength={80}
        pattern="[a-z0-9]+(-[a-z0-9]+)*"
        ayuda={
          pagina
            ? 'Cambiarlo rompe los enlaces que ya apunten a esta página.'
            : 'Minúsculas, números y guiones. Si se deja vacío se deriva del título.'
        }
        defaultValue={pagina?.slug ?? ''}
      />

      <AreaTexto
        etiqueta="Resumen"
        name="resumen"
        maxLength={400}
        rows={3}
        defaultValue={pagina?.resumen ?? ''}
      />

      <EditorBloques inicial={bloques} etiqueta="Contenido de la página" />

      <fieldset className="border-borde flex flex-col gap-5 border-t p-0 pt-5">
        <legend className="text-titulo-4 font-bold">Buscadores</legend>
        <p className="text-menor text-texto-suave -mt-3">
          Si se dejan vacíos, el sitio usa el título y el resumen de arriba.
        </p>

        <Campo
          etiqueta="Título para buscadores"
          name="seoTitulo"
          maxLength={70}
          ayuda="Hasta 70 caracteres."
          defaultValue={pagina?.seoTitulo ?? ''}
        />
        <AreaTexto
          etiqueta="Descripción para buscadores"
          name="seoDescripcion"
          maxLength={160}
          rows={2}
          ayuda="Hasta 160 caracteres."
          defaultValue={pagina?.seoDescripcion ?? ''}
        />
      </fieldset>

      <div className="border-borde flex flex-wrap items-center gap-3 border-t pt-5">
        <Boton type="submit" disabled={enviando}>
          {enviando ? 'Guardando…' : pagina ? 'Guardar cambios' : 'Crear página'}
        </Boton>
      </div>
    </form>
  );
}
