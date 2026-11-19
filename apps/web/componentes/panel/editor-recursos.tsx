'use client';

import type { RecursoEstudiante } from '@plataforma/types';
import { useId, useRef, useState } from 'react';
import { Boton, Campo } from '@plataforma/ui';
import { guardarRecursos } from '../../acciones/panel';
import { ESTADO_INICIAL_PANEL } from '../../acciones/estados';
import { useActionState } from 'react';
import { MensajesPanel } from './mensajes';

/**
 * Lista de enlaces del portal del estudiante.
 *
 * Mismo mecanismo que el editor de bloques: la lista vive en estado del
 * navegador y viaja como JSON en un campo oculto, para que el formulario siga
 * siendo un `<form>` con su accion de servidor y nadie tenga que pedir la API
 * desde el navegador.
 *
 * El orden importa —es el orden en que se ven en el portal— y por eso hay
 * subir y bajar en vez de ordenar por un numero: con cinco filas, mover es mas
 * directo que numerar.
 */

type Fila = { clave: string; recurso: RecursoEstudiante };

export function EditorRecursos({ inicial }: { inicial: RecursoEstudiante[] }) {
  const base = useId();
  const contador = useRef(inicial.length);
  const [estado, accion, enviando] = useActionState(guardarRecursos, ESTADO_INICIAL_PANEL);

  const [filas, setFilas] = useState<Fila[]>(() =>
    inicial.map((recurso, indice) => ({ clave: `${base}-${indice}`, recurso })),
  );

  const agregar = () => {
    contador.current += 1;
    setFilas((previas) => [
      ...previas,
      {
        clave: `${base}-nuevo-${contador.current}`,
        recurso: { titulo: '', url: '', descripcion: '' },
      },
    ]);
  };

  const cambiar = (clave: string, cambio: Partial<RecursoEstudiante>) =>
    setFilas((previas) =>
      previas.map((fila) =>
        fila.clave === clave ? { ...fila, recurso: { ...fila.recurso, ...cambio } } : fila,
      ),
    );

  const quitar = (clave: string) =>
    setFilas((previas) => previas.filter((fila) => fila.clave !== clave));

  const mover = (indice: number, desplazamiento: number) =>
    setFilas((previas) => {
      const destino = indice + desplazamiento;
      if (destino < 0 || destino >= previas.length) return previas;
      const copia = [...previas];
      const fila = copia[indice];
      const otra = copia[destino];
      if (!fila || !otra) return previas;
      copia[indice] = otra;
      copia[destino] = fila;
      return copia;
    });

  // Las filas a medio llenar no se mandan: una sin titulo o sin direccion no
  // puede pintar un enlace.
  const utiles = filas
    .map((fila) => fila.recurso)
    .filter((recurso) => recurso.titulo.trim() !== '' && recurso.url.trim() !== '')
    .map((recurso) => ({
      titulo: recurso.titulo.trim(),
      url: recurso.url.trim(),
      ...(recurso.descripcion?.trim() ? { descripcion: recurso.descripcion.trim() } : {}),
    }));

  return (
    <form action={accion} className="flex flex-col gap-6">
      <MensajesPanel estado={estado} />
      <input type="hidden" name="recursos" value={JSON.stringify(utiles)} />

      {filas.length === 0 && (
        <p className="text-menor text-texto-suave">
          Todavía no hay enlaces. El portal del estudiante muestra un aviso en su lugar.
        </p>
      )}

      <ul className="flex flex-col gap-5">
        {filas.map((fila, indice) => (
          <li
            key={fila.clave}
            className="border-borde rounded-media flex flex-col gap-4 border p-4"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-micro text-texto-tenue font-semibold tracking-wide uppercase">
                Enlace {indice + 1}
              </p>
              <div className="flex gap-2">
                <Boton
                  type="button"
                  variante="fantasma"
                  tamano="pequeno"
                  onClick={() => mover(indice, -1)}
                  disabled={indice === 0}
                >
                  Subir
                </Boton>
                <Boton
                  type="button"
                  variante="fantasma"
                  tamano="pequeno"
                  onClick={() => mover(indice, 1)}
                  disabled={indice === filas.length - 1}
                >
                  Bajar
                </Boton>
                <Boton
                  type="button"
                  variante="fantasma"
                  tamano="pequeno"
                  onClick={() => quitar(fila.clave)}
                >
                  Quitar
                </Boton>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Campo
                etiqueta="Título"
                value={fila.recurso.titulo}
                maxLength={120}
                onChange={(evento) => cambiar(fila.clave, { titulo: evento.target.value })}
              />
              <Campo
                etiqueta="Dirección"
                type="url"
                value={fila.recurso.url}
                maxLength={600}
                placeholder="https://…"
                onChange={(evento) => cambiar(fila.clave, { url: evento.target.value })}
              />
            </div>

            <Campo
              etiqueta="Descripción"
              value={fila.recurso.descripcion ?? ''}
              maxLength={200}
              ayuda="Una línea sobre para qué sirve. Opcional."
              onChange={(evento) => cambiar(fila.clave, { descripcion: evento.target.value })}
            />
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap gap-3">
        <Boton type="button" variante="secundario" onClick={agregar}>
          Agregar un enlace
        </Boton>
        <Boton type="submit" disabled={enviando}>
          {enviando ? 'Guardando…' : 'Guardar enlaces'}
        </Boton>
      </div>
    </form>
  );
}
