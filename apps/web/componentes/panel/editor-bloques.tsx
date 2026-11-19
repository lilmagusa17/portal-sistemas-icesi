'use client';

import type { Bloque } from '@plataforma/types';
import { useId, useRef, useState } from 'react';
import { AreaTexto, Boton, Campo, Insignia } from '@plataforma/ui';

/**
 * Editor de contenido por bloques.
 *
 * El plan de la fase hablaba de un editor TipTap, y a propósito no se usó: el
 * sitio no renderiza HTML libre ni un documento de TipTap, sino la lista de
 * bloques que valida `esquemaBloque` en `packages/types`. Meter TipTap habria
 * obligado a escribir y mantener un conversor en los dos sentidos —y a decidir
 * qué hacer con el HTML que no tiene bloque equivalente— para terminar
 * ofreciendo las mismas seis piezas que ofrece esta pantalla. Lo que se pierde
 * es el texto enriquecido dentro de un parrafo (negritas, enlaces); lo que se
 * gana es que lo guardado siempre se puede dibujar.
 *
 * Todo viaja en un campo oculto como JSON. Es lo que permite que el formulario
 * entero siga siendo un `<form>` normal con su accion de servidor, sin pedir la
 * API desde el navegador.
 */

const NOMBRES = {
  parrafo: 'Párrafo',
  titulo: 'Título',
  lista: 'Lista',
  cita: 'Cita',
  destacado: 'Destacado',
  cifras: 'Cifras',
} as const;

type Tipo = keyof typeof NOMBRES;

const TIPOS = Object.keys(NOMBRES) as Tipo[];

/** Cada bloque lleva una clave estable: el indice cambiaria al reordenar. */
type Fila = {
  clave: string;
  bloque: Bloque;
  /**
   * Texto crudo de los bloques que se escriben por lineas (lista y cifras).
   * Se guarda aparte para que al escribir no se reformatee lo que la persona
   * todavia esta tecleando.
   */
  crudo: string;
};

function nuevoBloque(tipo: Tipo): Bloque {
  switch (tipo) {
    case 'titulo':
      return { tipo: 'titulo', texto: '', nivel: 2 };
    case 'lista':
      return { tipo: 'lista', items: [] };
    case 'cita':
      return { tipo: 'cita', texto: '' };
    case 'destacado':
      return { tipo: 'destacado', texto: '' };
    case 'cifras':
      return { tipo: 'cifras', items: [] };
    default:
      return { tipo: 'parrafo', texto: '' };
  }
}

function crudoDe(bloque: Bloque): string {
  if (bloque.tipo === 'lista') return bloque.items.join('\n');
  if (bloque.tipo === 'cifras') {
    return bloque.items.map((item) => `${item.cifra} | ${item.etiqueta}`).join('\n');
  }
  return '';
}

function lineas(valor: string): string[] {
  return valor
    .split('\n')
    .map((linea) => linea.trim())
    .filter((linea) => linea.length > 0);
}

/** `1200 | estudiantes` por linea. Sin la barra, la cifra queda sin etiqueta. */
function cifras(valor: string): { cifra: string; etiqueta: string }[] {
  return lineas(valor).map((linea) => {
    const [cifra, etiqueta] = linea.split('|');
    return { cifra: (cifra ?? '').trim(), etiqueta: (etiqueta ?? '').trim() };
  });
}

export function EditorBloques({
  nombre = 'bloques',
  inicial,
  etiqueta = 'Contenido',
  ayuda,
}: {
  nombre?: string;
  inicial: Bloque[];
  etiqueta?: string;
  ayuda?: string;
}) {
  const base = useId();
  const contador = useRef(inicial.length);

  const [filas, setFilas] = useState<Fila[]>(() =>
    inicial.map((bloque, indice) => ({
      clave: `${base}-${indice}`,
      bloque,
      crudo: crudoDe(bloque),
    })),
  );

  const agregar = (tipo: Tipo) => {
    contador.current += 1;
    const bloque = nuevoBloque(tipo);
    setFilas((previas) => [
      ...previas,
      { clave: `${base}-nuevo-${contador.current}`, bloque, crudo: '' },
    ]);
  };

  const cambiar = (clave: string, cambio: (fila: Fila) => Fila) =>
    setFilas((previas) => previas.map((fila) => (fila.clave === clave ? cambio(fila) : fila)));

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

  const dibujar = (fila: Fila) => {
    const { bloque, clave } = fila;

    switch (bloque.tipo) {
      case 'titulo':
        return (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Campo
                etiqueta="Texto del título"
                value={bloque.texto}
                onChange={(evento) =>
                  cambiar(clave, (f) => ({
                    ...f,
                    bloque: { ...bloque, texto: evento.target.value },
                  }))
                }
              />
            </div>
            <div className="sm:w-56">
              <label
                htmlFor={`${clave}-nivel`}
                className="text-menor text-texto mb-1.5 block font-semibold"
              >
                Jerarquía
              </label>
              <select
                id={`${clave}-nivel`}
                value={String(bloque.nivel ?? 2)}
                onChange={(evento) =>
                  cambiar(clave, (f) => ({
                    ...f,
                    bloque: { ...bloque, nivel: evento.target.value === '3' ? 3 : 2 },
                  }))
                }
                className="border-borde-fuerte bg-blanco rounded-sutil w-full border px-3 py-2.5 text-base"
              >
                <option value="2">Título de sección</option>
                <option value="3">Subtítulo</option>
              </select>
            </div>
          </div>
        );

      case 'lista':
        return (
          <AreaTexto
            etiqueta="Puntos de la lista"
            ayuda="Uno por línea. Las líneas vacías se descartan."
            rows={4}
            value={fila.crudo}
            onChange={(evento) =>
              cambiar(clave, (f) => ({
                ...f,
                crudo: evento.target.value,
                bloque: { tipo: 'lista', items: lineas(evento.target.value) },
              }))
            }
          />
        );

      case 'cita':
        return (
          <div className="flex flex-col gap-3">
            <AreaTexto
              etiqueta="Cita"
              rows={3}
              value={bloque.texto}
              onChange={(evento) =>
                cambiar(clave, (f) => ({
                  ...f,
                  bloque: { ...bloque, texto: evento.target.value },
                }))
              }
            />
            <Campo
              etiqueta="Quién lo dice"
              ayuda="Opcional."
              value={bloque.autor ?? ''}
              onChange={(evento) =>
                cambiar(clave, (f) => ({
                  ...f,
                  bloque: { ...bloque, autor: evento.target.value },
                }))
              }
            />
          </div>
        );

      case 'destacado':
        return (
          <div className="flex flex-col gap-3">
            <Campo
              etiqueta="Título del bloque"
              ayuda="Opcional."
              value={bloque.titulo ?? ''}
              onChange={(evento) =>
                cambiar(clave, (f) => ({
                  ...f,
                  bloque: { ...bloque, titulo: evento.target.value },
                }))
              }
            />
            <AreaTexto
              etiqueta="Texto"
              rows={3}
              value={bloque.texto}
              onChange={(evento) =>
                cambiar(clave, (f) => ({
                  ...f,
                  bloque: { ...bloque, texto: evento.target.value },
                }))
              }
            />
            <div className="sm:w-56">
              <label
                htmlFor={`${clave}-tono`}
                className="text-menor text-texto mb-1.5 block font-semibold"
              >
                Color de fondo
              </label>
              <select
                id={`${clave}-tono`}
                value={bloque.tono ?? ''}
                onChange={(evento) => {
                  const valor = evento.target.value;
                  cambiar(clave, (f) => ({
                    ...f,
                    bloque: {
                      ...bloque,
                      ...(valor === 'amarillo' || valor === 'verde' || valor === 'naranja'
                        ? { tono: valor }
                        : { tono: undefined }),
                    },
                  }));
                }}
                className="border-borde-fuerte bg-blanco rounded-sutil w-full border px-3 py-2.5 text-base"
              >
                <option value="">Sin color</option>
                <option value="amarillo">Amarillo</option>
                <option value="verde">Verde</option>
                <option value="naranja">Naranja</option>
              </select>
            </div>
          </div>
        );

      case 'cifras':
        return (
          <AreaTexto
            etiqueta="Cifras"
            ayuda="Una por línea, con el formato: cifra | qué significa. Por ejemplo: 1 200 | estudiantes."
            rows={4}
            value={fila.crudo}
            onChange={(evento) =>
              cambiar(clave, (f) => ({
                ...f,
                crudo: evento.target.value,
                bloque: { tipo: 'cifras', items: cifras(evento.target.value) },
              }))
            }
          />
        );

      default:
        return (
          <AreaTexto
            etiqueta="Párrafo"
            rows={4}
            value={bloque.texto}
            onChange={(evento) =>
              cambiar(clave, (f) => ({
                ...f,
                bloque: { tipo: 'parrafo', texto: evento.target.value },
              }))
            }
          />
        );
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <p className="text-menor text-texto font-semibold">{etiqueta}</p>
        {ayuda && <p className="text-menor text-texto-suave">{ayuda}</p>}
      </div>

      {filas.length === 0 && (
        <p className="border-borde rounded-media bg-fondo-sutil text-menor text-texto-suave border border-dashed p-6">
          Todavía no hay contenido. Agrega un bloque para empezar.
        </p>
      )}

      <ol className="flex flex-col gap-4">
        {filas.map((fila, indice) => (
          <li
            key={fila.clave}
            className="border-borde rounded-media flex flex-col gap-4 border p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Insignia>
                {indice + 1}. {NOMBRES[fila.bloque.tipo]}
              </Insignia>

              <div className="flex gap-2">
                <Boton
                  variante="fantasma"
                  tamano="pequeno"
                  onClick={() => mover(indice, -1)}
                  disabled={indice === 0}
                  aria-label={`Subir el bloque ${indice + 1}`}
                >
                  Subir
                </Boton>
                <Boton
                  variante="fantasma"
                  tamano="pequeno"
                  onClick={() => mover(indice, 1)}
                  disabled={indice === filas.length - 1}
                  aria-label={`Bajar el bloque ${indice + 1}`}
                >
                  Bajar
                </Boton>
                <Boton
                  variante="fantasma"
                  tamano="pequeno"
                  onClick={() => quitar(fila.clave)}
                  aria-label={`Quitar el bloque ${indice + 1}`}
                >
                  Quitar
                </Boton>
              </div>
            </div>

            {dibujar(fila)}
          </li>
        ))}
      </ol>

      <div className="border-borde flex flex-wrap gap-2 border-t pt-4">
        <p className="text-menor text-texto-suave w-full">Agregar un bloque:</p>
        {TIPOS.map((tipo) => (
          <Boton key={tipo} variante="secundario" tamano="pequeno" onClick={() => agregar(tipo)}>
            {NOMBRES[tipo]}
          </Boton>
        ))}
      </div>

      {/*
        Lo que se envia. Los bloques vacios se descartan al serializar: un
        parrafo sin texto no deberia llegar a la base solo porque alguien
        agrego el bloque y cambio de idea.
      */}
      <input
        type="hidden"
        name={nombre}
        value={JSON.stringify(
          filas
            .map((fila) => fila.bloque)
            .filter((bloque) =>
              bloque.tipo === 'lista' || bloque.tipo === 'cifras'
                ? bloque.items.length > 0
                : bloque.texto.trim().length > 0,
            ),
        )}
      />
    </div>
  );
}
