'use client';

import type { CampoFormulario, PasoFormulario, TipoCampo } from '@plataforma/types';
import { useActionState, useId, useRef, useState } from 'react';
import { Alerta, AreaTexto, Boton, Campo, Casilla, Insignia } from '@plataforma/ui';
import { guardarConvocatoria, publicarCuestionario } from '../../acciones/panel';
import { ESTADO_INICIAL_PANEL } from '../../acciones/estados';
import { MensajesPanel } from './mensajes';

/**
 * Editor del cuestionario de inscripcion.
 *
 * Las preguntas viven en la base como esquema versionado (Fase 2), no en el
 * codigo: esta pantalla es la que permite cambiarlas sin un despliegue.
 *
 * Publicar **crea una version nueva** en vez de editar la vigente. Es la unica
 * forma de que las inscripciones ya enviadas conserven las preguntas que
 * respondieron: si se editara en el sitio, una respuesta guardada bajo el campo
 * `colegio` podria terminar mostrandose bajo una pregunta distinta.
 *
 * El `id` de cada campo es la clave con la que se guarda la respuesta. Cambiar
 * un id no renombra nada: crea una pregunta nueva y deja la anterior sin
 * etiqueta en las inscripciones viejas. El aviso esta junto al campo.
 */

const NOMBRE_TIPO: Record<TipoCampo, string> = {
  texto: 'Texto corto',
  parrafo: 'Texto largo',
  email: 'Correo',
  telefono: 'Teléfono',
  numero: 'Número',
  seleccion: 'Lista de opciones',
  casilla: 'Casilla para marcar',
};

const TIPOS = Object.keys(NOMBRE_TIPO) as TipoCampo[];

type FilaCampo = CampoFormulario & { clave: string; opcionesCrudas: string };
type FilaPaso = {
  clave: string;
  id: string;
  titulo: string;
  descripcion: string;
  campos: FilaCampo[];
};

function lineas(valor: string): string[] {
  return valor
    .split('\n')
    .map((linea) => linea.trim())
    .filter((linea) => linea.length > 0);
}

/** Convierte una etiqueta en un id usable como clave de respuesta. */
function aIdentificador(valor: string): string {
  return valor
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export function EditorCuestionario({
  titulo,
  descripcion,
  pasos,
  version,
}: {
  titulo: string;
  descripcion: string | null;
  pasos: PasoFormulario[];
  version: number | null;
}) {
  const base = useId();
  const contador = useRef(0);
  const [estado, accion, enviando] = useActionState(publicarCuestionario, ESTADO_INICIAL_PANEL);
  // La `key` de cada campo cambia en cada intento fallido para remontarlo con lo
  // que se envio; el porque esta en `intento`, en acciones/estados.ts.
  const intento = estado.intento ?? 0;

  const [filas, setFilas] = useState<FilaPaso[]>(() =>
    pasos.map((paso, indicePaso) => ({
      clave: `${base}-p${indicePaso}`,
      id: paso.id,
      titulo: paso.titulo,
      descripcion: paso.descripcion ?? '',
      campos: paso.campos.map((campo, indiceCampo) => ({
        ...campo,
        clave: `${base}-p${indicePaso}c${indiceCampo}`,
        opcionesCrudas: (campo.opciones ?? []).join('\n'),
      })),
    })),
  );

  const nuevaClave = () => {
    contador.current += 1;
    return `${base}-nuevo-${contador.current}`;
  };

  const cambiarPaso = (clave: string, cambio: (paso: FilaPaso) => FilaPaso) =>
    setFilas((previas) => previas.map((paso) => (paso.clave === clave ? cambio(paso) : paso)));

  const cambiarCampo = (
    clavePaso: string,
    claveCampo: string,
    cambio: (campo: FilaCampo) => FilaCampo,
  ) =>
    cambiarPaso(clavePaso, (paso) => ({
      ...paso,
      campos: paso.campos.map((campo) => (campo.clave === claveCampo ? cambio(campo) : campo)),
    }));

  const agregarPaso = () =>
    setFilas((previas) => [
      ...previas,
      {
        clave: nuevaClave(),
        id: `paso-${previas.length + 1}`,
        titulo: '',
        descripcion: '',
        campos: [],
      },
    ]);

  const quitarPaso = (clave: string) =>
    setFilas((previas) => previas.filter((paso) => paso.clave !== clave));

  const agregarCampo = (clavePaso: string) =>
    cambiarPaso(clavePaso, (paso) => ({
      ...paso,
      campos: [
        ...paso.campos,
        {
          clave: nuevaClave(),
          id: '',
          etiqueta: '',
          tipo: 'texto',
          obligatorio: false,
          opcionesCrudas: '',
        },
      ],
    }));

  const quitarCampo = (clavePaso: string, claveCampo: string) =>
    cambiarPaso(clavePaso, (paso) => ({
      ...paso,
      campos: paso.campos.filter((campo) => campo.clave !== claveCampo),
    }));

  const moverCampo = (clavePaso: string, indice: number, desplazamiento: number) =>
    cambiarPaso(clavePaso, (paso) => {
      const destino = indice + desplazamiento;
      if (destino < 0 || destino >= paso.campos.length) return paso;
      const copia = [...paso.campos];
      const campo = copia[indice];
      const otro = copia[destino];
      if (!campo || !otro) return paso;
      copia[indice] = otro;
      copia[destino] = campo;
      return { ...paso, campos: copia };
    });

  // Lo que se envia: el esquema que la API vuelve a validar antes de publicar.
  const esquema = {
    pasos: filas.map((paso) => ({
      id: paso.id || aIdentificador(paso.titulo),
      titulo: paso.titulo,
      ...(paso.descripcion ? { descripcion: paso.descripcion } : {}),
      campos: paso.campos.map((campo) => ({
        id: campo.id || aIdentificador(campo.etiqueta),
        etiqueta: campo.etiqueta,
        tipo: campo.tipo,
        obligatorio: campo.obligatorio,
        ...(campo.ayuda ? { ayuda: campo.ayuda } : {}),
        ...(campo.tipo === 'seleccion' ? { opciones: lineas(campo.opcionesCrudas) } : {}),
      })),
    })),
  };

  return (
    <form action={accion} className="flex flex-col gap-6">
      <MensajesPanel estado={estado} />

      <Alerta tono="informacion" titulo="Publicar crea una versión nueva">
        {version === null
          ? 'Todavía no hay un cuestionario publicado: al publicar se crea la versión 1.'
          : `La versión vigente es la ${version}. Al publicar se crea la ${version + 1} y las inscripciones ya enviadas conservan las preguntas con las que se llenaron.`}
      </Alerta>

      <Campo
        key={`titulo-${intento}`}
        etiqueta="Título del cuestionario"
        name="titulo"
        required
        maxLength={160}
        defaultValue={estado.valores?.['titulo'] ?? titulo}
      />
      <AreaTexto
        key={`descripcion-${intento}`}
        etiqueta="Descripción"
        name="descripcion"
        maxLength={400}
        rows={2}
        ayuda="Se muestra arriba del formulario, en el sitio."
        defaultValue={estado.valores?.['descripcion'] ?? descripcion ?? ''}
      />

      <ol className="flex flex-col gap-6">
        {filas.map((paso, indicePaso) => (
          <li
            key={paso.clave}
            className="border-borde rounded-media bg-fondo-sutil flex flex-col gap-5 border p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Insignia tono="azul">Paso {indicePaso + 1}</Insignia>
              <Boton
                variante="fantasma"
                tamano="pequeno"
                onClick={() => quitarPaso(paso.clave)}
                disabled={filas.length === 1}
              >
                Quitar paso
              </Boton>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Campo
                etiqueta="Título del paso"
                value={paso.titulo}
                onChange={(evento) =>
                  cambiarPaso(paso.clave, (p) => ({ ...p, titulo: evento.target.value }))
                }
              />
              <Campo
                etiqueta="Identificador del paso"
                value={paso.id}
                ayuda="Sin espacios. Si se deja vacío se deriva del título."
                onChange={(evento) =>
                  cambiarPaso(paso.clave, (p) => ({ ...p, id: evento.target.value }))
                }
              />
            </div>

            <AreaTexto
              etiqueta="Descripción del paso"
              rows={2}
              value={paso.descripcion}
              onChange={(evento) =>
                cambiarPaso(paso.clave, (p) => ({ ...p, descripcion: evento.target.value }))
              }
            />

            <ol className="flex flex-col gap-4">
              {paso.campos.map((campo, indiceCampo) => (
                <li
                  key={campo.clave}
                  className="border-borde bg-blanco rounded-media flex flex-col gap-4 border p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-menor text-texto-suave font-semibold">
                      Pregunta {indiceCampo + 1}
                    </p>
                    <div className="flex gap-2">
                      <Boton
                        variante="fantasma"
                        tamano="pequeno"
                        onClick={() => moverCampo(paso.clave, indiceCampo, -1)}
                        disabled={indiceCampo === 0}
                      >
                        Subir
                      </Boton>
                      <Boton
                        variante="fantasma"
                        tamano="pequeno"
                        onClick={() => moverCampo(paso.clave, indiceCampo, 1)}
                        disabled={indiceCampo === paso.campos.length - 1}
                      >
                        Bajar
                      </Boton>
                      <Boton
                        variante="fantasma"
                        tamano="pequeno"
                        onClick={() => quitarCampo(paso.clave, campo.clave)}
                      >
                        Quitar
                      </Boton>
                    </div>
                  </div>

                  <Campo
                    etiqueta="Pregunta"
                    value={campo.etiqueta}
                    onChange={(evento) =>
                      cambiarCampo(paso.clave, campo.clave, (c) => ({
                        ...c,
                        etiqueta: evento.target.value,
                      }))
                    }
                  />

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Campo
                      etiqueta="Identificador"
                      value={campo.id}
                      ayuda="Es la clave con la que se guarda la respuesta. Cambiarlo crea una pregunta nueva."
                      onChange={(evento) =>
                        cambiarCampo(paso.clave, campo.clave, (c) => ({
                          ...c,
                          id: evento.target.value,
                        }))
                      }
                    />
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor={`${campo.clave}-tipo`}
                        className="text-menor text-texto font-semibold"
                      >
                        Tipo de respuesta
                      </label>
                      <select
                        id={`${campo.clave}-tipo`}
                        value={campo.tipo}
                        onChange={(evento) =>
                          cambiarCampo(paso.clave, campo.clave, (c) => ({
                            ...c,
                            tipo: evento.target.value as TipoCampo,
                          }))
                        }
                        className="border-borde-fuerte bg-blanco rounded-sutil w-full border px-3 py-2.5 text-base"
                      >
                        {TIPOS.map((tipo) => (
                          <option key={tipo} value={tipo}>
                            {NOMBRE_TIPO[tipo]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <Campo
                    etiqueta="Texto de ayuda"
                    value={campo.ayuda ?? ''}
                    ayuda="Opcional. Se muestra debajo de la pregunta."
                    onChange={(evento) =>
                      cambiarCampo(paso.clave, campo.clave, (c) => ({
                        ...c,
                        ayuda: evento.target.value,
                      }))
                    }
                  />

                  {campo.tipo === 'seleccion' && (
                    <AreaTexto
                      etiqueta="Opciones"
                      rows={4}
                      value={campo.opcionesCrudas}
                      ayuda="Una por línea. Una lista de opciones sin opciones no se puede publicar."
                      onChange={(evento) =>
                        cambiarCampo(paso.clave, campo.clave, (c) => ({
                          ...c,
                          opcionesCrudas: evento.target.value,
                        }))
                      }
                    />
                  )}

                  <Casilla
                    etiqueta="Obligatoria"
                    checked={campo.obligatorio}
                    onChange={(evento) =>
                      cambiarCampo(paso.clave, campo.clave, (c) => ({
                        ...c,
                        obligatorio: evento.target.checked,
                      }))
                    }
                  />
                </li>
              ))}
            </ol>

            <Boton variante="secundario" tamano="pequeno" onClick={() => agregarCampo(paso.clave)}>
              Agregar pregunta
            </Boton>
          </li>
        ))}
      </ol>

      <div>
        <Boton variante="secundario" onClick={agregarPaso}>
          Agregar paso
        </Boton>
      </div>

      <input type="hidden" name="esquema" value={JSON.stringify(esquema)} />

      <div className="border-borde flex flex-wrap items-center gap-3 border-t pt-5">
        <Boton type="submit" disabled={enviando}>
          {enviando ? 'Publicando…' : 'Publicar cuestionario'}
        </Boton>
        <p className="text-menor text-texto-suave">
          Queda vigente de inmediato para quien entre a inscribirse.
        </p>
      </div>
    </form>
  );
}

/**
 * Convocatoria vigente y si esta abierta.
 *
 * Va aparte del cuestionario porque son decisiones de distinto ritmo: las
 * preguntas se cambian una vez al ano y el cierre de la convocatoria, cada
 * semestre. Cerrar no borra nada: el sitio muestra el mensaje de cierre y deja
 * de aceptar envios.
 */
export function FormularioConvocatoria({
  convocatoria,
  abierta,
  mensajeCierre,
}: {
  convocatoria: string;
  abierta: boolean;
  mensajeCierre: string | null;
}) {
  const [estado, accion, enviando] = useActionState(guardarConvocatoria, ESTADO_INICIAL_PANEL);
  // La `key` de cada campo cambia en cada intento fallido para remontarlo con lo
  // que se envio; el porque esta en `intento`, en acciones/estados.ts.
  const intento = estado.intento ?? 0;

  return (
    <form action={accion} className="flex flex-col gap-5">
      <MensajesPanel estado={estado} />

      <Campo
        key={`convocatoria-${intento}`}
        etiqueta="Convocatoria"
        name="convocatoria"
        required
        maxLength={20}
        ayuda="Por ejemplo 2027-1. Una persona solo puede inscribirse una vez por convocatoria."
        defaultValue={estado.valores?.['convocatoria'] ?? convocatoria}
      />

      <Casilla
        key={`abierta-${intento}`}
        name="abierta"
        value="si"
        defaultChecked={estado.valores ? estado.valores['abierta'] === 'si' : abierta}
        etiqueta="Inscripciones abiertas"
        ayuda="Si se desmarca, el sitio deja de aceptar envíos y muestra el mensaje de abajo."
      />

      <AreaTexto
        key={`mensajeCierre-${intento}`}
        etiqueta="Mensaje de cierre"
        name="mensajeCierre"
        rows={3}
        maxLength={400}
        defaultValue={estado.valores?.['mensajeCierre'] ?? mensajeCierre ?? ''}
      />

      <Boton type="submit" variante="secundario" disabled={enviando}>
        {enviando ? 'Guardando…' : 'Guardar convocatoria'}
      </Boton>
    </form>
  );
}
