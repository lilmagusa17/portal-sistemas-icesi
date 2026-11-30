'use client';

import type { MedioAdmin } from '@plataforma/types';
import { useActionState } from 'react';
import { Boton, Campo, Insignia } from '@plataforma/ui';
import { actualizarMedio, eliminarMedio, registrarMedio } from '../../acciones/panel';
import { ESTADO_INICIAL_PANEL } from '../../acciones/estados';
import { MensajesPanel } from './mensajes';
import { Selector } from './selector';

/**
 * Biblioteca de medios.
 *
 * Aqui se registra un archivo que ya esta alojado en otro lado, no se sube: la
 * subida firmada a Cloudinary y el recorte son Fase 9. Hasta entonces esto es
 * lo que permite que el panel elija portadas e imagenes de galeria sin tocar
 * la base a mano.
 *
 * El texto alternativo es obligatorio desde el modelo de datos (Fase 2): una
 * imagen sin descripcion no entra, y por eso tampoco se puede dejar vacio al
 * editar.
 */
export function FormularioMedio() {
  const [estado, accion, enviando] = useActionState(registrarMedio, ESTADO_INICIAL_PANEL);
  // La `key` de cada campo cambia en cada intento fallido para remontarlo con lo
  // que se envio; el porque esta en `intento`, en acciones/estados.ts.
  const intento = estado.intento ?? 0;

  return (
    <form action={accion} className="flex flex-col gap-5">
      <MensajesPanel estado={estado} />

      <Campo
        key={`url-${intento}`}
        etiqueta="Dirección del archivo"
        name="url"
        type="url"
        required
        maxLength={600}
        ayuda="URL completa del archivo ya alojado."
        placeholder="https://res.cloudinary.com/…"
        defaultValue={estado.valores?.['url'] ?? ''}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <Selector
          key={`tipo-${intento}`}
          etiqueta="Tipo"
          name="tipo"
          valorInicial={estado.valores?.['tipo'] ?? 'IMAGEN'}
          opciones={[
            { valor: 'IMAGEN', etiqueta: 'Imagen' },
            { valor: 'VIDEO', etiqueta: 'Video' },
          ]}
        />
        <Campo
          key={`credito-${intento}`}
          etiqueta="Créditos"
          name="credito"
          maxLength={200}
          ayuda="Quién tomó la foto o grabó el video. Opcional."
          defaultValue={estado.valores?.['credito'] ?? ''}
        />
      </div>

      <Campo
        key={`alt-${intento}`}
        etiqueta="Texto alternativo"
        name="alt"
        required
        minLength={3}
        maxLength={300}
        ayuda="Describe la imagen para quien no la ve. Obligatorio."
        defaultValue={estado.valores?.['alt'] ?? ''}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <Campo
          key={`ancho-${intento}`}
          etiqueta="Ancho en píxeles"
          name="ancho"
          type="number"
          min={1}
          ayuda="Opcional."
          defaultValue={estado.valores?.['ancho'] ?? ''}
        />
        <Campo
          key={`alto-${intento}`}
          etiqueta="Alto en píxeles"
          name="alto"
          type="number"
          min={1}
          ayuda="Opcional."
          defaultValue={estado.valores?.['alto'] ?? ''}
        />
      </div>

      <Boton type="submit" disabled={enviando}>
        {enviando ? 'Registrando…' : 'Registrar archivo'}
      </Boton>
    </form>
  );
}

/** Edicion en linea del texto alternativo y los creditos de un archivo. */
export function FilaMedio({ medio }: { medio: MedioAdmin }) {
  const [guardado, guardar, guardando] = useActionState(actualizarMedio, ESTADO_INICIAL_PANEL);
  const [borrado, borrar, borrando] = useActionState(eliminarMedio, ESTADO_INICIAL_PANEL);
  // La `key` de cada campo cambia en cada intento fallido para remontarlo con lo
  // que se envio; el porque esta en `intento`, en acciones/estados.ts.
  const intento = guardado.intento ?? 0;

  return (
    <div className="border-borde rounded-media flex flex-col gap-4 border p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Insignia tono={medio.tipo === 'VIDEO' ? 'morado' : 'neutro'}>
          {medio.tipo === 'VIDEO' ? 'Video' : 'Imagen'}
        </Insignia>
        <a
          href={medio.url}
          target="_blank"
          rel="noreferrer"
          className="text-menor text-azul max-w-full truncate underline underline-offset-2"
        >
          {medio.url}
        </a>
      </div>

      <MensajesPanel estado={guardado} />
      <MensajesPanel estado={borrado} />

      <form action={guardar} className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <input type="hidden" name="id" value={medio.id} />
        <div className="flex-1">
          <Campo
            key={`alt-${intento}`}
            etiqueta="Texto alternativo"
            name="alt"
            required
            minLength={3}
            maxLength={300}
            defaultValue={guardado.valores?.['alt'] ?? medio.alt}
          />
        </div>
        <div className="flex-1">
          <Campo
            key={`credito-${intento}`}
            etiqueta="Créditos"
            name="credito"
            maxLength={200}
            defaultValue={guardado.valores?.['credito'] ?? medio.credito ?? ''}
          />
        </div>
        <Boton type="submit" variante="secundario" disabled={guardando}>
          {guardando ? 'Guardando…' : 'Guardar'}
        </Boton>
      </form>

      {/*
        Borrar si: un archivo no es contenido publicado, es un insumo. La API
        rechaza el borrado cuando esta en uso, asi que no se puede dejar una
        galeria o una portada apuntando al vacio.
      */}
      <form action={borrar} className="border-borde border-t pt-4">
        <input type="hidden" name="id" value={medio.id} />
        <Boton type="submit" variante="fantasma" tamano="pequeno" disabled={borrando}>
          {borrando ? 'Borrando…' : 'Borrar archivo'}
        </Boton>
      </form>
    </div>
  );
}
