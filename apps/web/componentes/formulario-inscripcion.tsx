'use client';

import type { CampoFormulario, PasoFormulario } from '@plataforma/types';
import { useEffect, useRef, useState } from 'react';
import { Alerta, AreaTexto, Boton, Campo, Casilla, Seleccion, cn } from '@plataforma/ui';
import { enviarInscripcion } from '../acciones/inscripcion';
import { ESTADO_INICIAL_INSCRIPCION } from '../acciones/estados';
import { useActionState } from 'react';

/**
 * Cuestionario de inscripcion, paso a paso.
 *
 * Los campos se dibujan desde el esquema que publica la API: esta pantalla no
 * sabe que preguntas hay y no hay que tocarla cuando el programa las cambie.
 *
 * Solo se monta el paso visible. Las respuestas de los otros viajan como campos
 * ocultos, que es lo que permite partir un unico formulario en pasos: un
 * `required` dentro de un bloque escondido con CSS bloquea el envio sin decir
 * donde, mientras que un campo oculto no se valida y si se envia.
 *
 * Lo escrito se guarda en el navegador mientras el formulario no se envie: son
 * tres pasos y cerrar la pestana por error no deberia costar empezar de nuevo.
 * El borrador nunca sale del equipo de quien lo escribe y se borra al enviar.
 */

type Valores = Record<string, string | boolean>;

const TIPO_HTML: Record<string, string> = {
  texto: 'text',
  email: 'email',
  telefono: 'tel',
  numero: 'number',
};

function valorInicial(campo: CampoFormulario, previos: Record<string, string>): string | boolean {
  if (campo.tipo === 'casilla') return false;
  return previos[campo.id] ?? '';
}

export function FormularioInscripcion({
  pasos,
  version,
  prellenado = {},
  canal,
}: {
  pasos: PasoFormulario[];
  /** Version del cuestionario: un borrador de otra version no sirve. */
  version: number;
  /** Datos que ya conocemos de quien tiene sesion, para no pedirlos dos veces. */
  prellenado?: Record<string, string>;
  canal?: string;
}) {
  const claveBorrador = `inscripcion-borrador-v${version}`;
  const [estado, accion, enviando] = useActionState(enviarInscripcion, ESTADO_INICIAL_INSCRIPCION);
  const [indice, setIndice] = useState(0);
  const [valores, setValores] = useState<Valores>(() =>
    Object.fromEntries(
      pasos.flatMap((paso) =>
        paso.campos.map((campo) => [campo.id, valorInicial(campo, prellenado)]),
      ),
    ),
  );
  const formulario = useRef<HTMLFormElement>(null);

  // Rescate del borrador. Va en un efecto y no en el estado inicial para que el
  // HTML del servidor y el del primer render del cliente coincidan.
  useEffect(() => {
    try {
      const guardado = window.localStorage.getItem(claveBorrador);
      if (!guardado) return;
      const datos = JSON.parse(guardado) as Valores;
      setValores((previos) => ({ ...previos, ...datos }));
    } catch {
      // Un borrador corrupto o el almacenamiento bloqueado no es un problema:
      // se empieza con el formulario vacio.
    }
  }, [claveBorrador]);

  useEffect(() => {
    try {
      window.localStorage.setItem(claveBorrador, JSON.stringify(valores));
    } catch {
      // Modo privado o cuota llena: el formulario sigue funcionando.
    }
  }, [claveBorrador, valores]);

  // `pasos` nunca llega vacio: la API valida que el esquema tenga al menos uno.
  const paso = pasos[indice] ?? pasos[0]!;
  const esUltimo = indice === pasos.length - 1;
  const idsDelPaso = new Set(paso.campos.map((campo) => campo.id));

  const anotar = (id: string, valor: string | boolean) =>
    setValores((previos) => ({ ...previos, [id]: valor }));

  /** Solo avanza si el navegador da por buenos los campos a la vista. */
  const siguiente = () => {
    if (formulario.current?.reportValidity() === false) return;
    setIndice((actual) => Math.min(actual + 1, pasos.length - 1));
  };

  const dibujar = (campo: CampoFormulario) => {
    const comunes = {
      key: campo.id,
      name: campo.id,
      etiqueta: campo.etiqueta,
      required: campo.obligatorio,
      ...(campo.ayuda ? { ayuda: campo.ayuda } : {}),
    };

    if (campo.tipo === 'casilla') {
      return (
        <Casilla
          {...comunes}
          value="si"
          checked={valores[campo.id] === true}
          onChange={(evento) => anotar(campo.id, evento.target.checked)}
        />
      );
    }

    if (campo.tipo === 'seleccion') {
      return (
        <Seleccion
          {...comunes}
          opciones={campo.opciones ?? []}
          marcador="Elige una opción"
          value={String(valores[campo.id] ?? '')}
          onChange={(evento) => anotar(campo.id, evento.target.value)}
        />
      );
    }

    if (campo.tipo === 'parrafo') {
      return (
        <AreaTexto
          {...comunes}
          maxLength={2000}
          value={String(valores[campo.id] ?? '')}
          onChange={(evento) => anotar(campo.id, evento.target.value)}
        />
      );
    }

    return (
      <Campo
        {...comunes}
        type={TIPO_HTML[campo.tipo] ?? 'text'}
        maxLength={campo.tipo === 'numero' ? undefined : 300}
        value={String(valores[campo.id] ?? '')}
        onChange={(evento) => anotar(campo.id, evento.target.value)}
      />
    );
  };

  return (
    <form ref={formulario} action={accion} className="flex flex-col gap-8" noValidate={false}>
      <ol className="flex flex-wrap gap-2" aria-label="Pasos del cuestionario">
        {pasos.map((item, numero) => (
          <li key={item.id}>
            <span
              aria-current={numero === indice ? 'step' : undefined}
              className={cn(
                'text-menor inline-flex items-center gap-2 rounded-sutil px-3 py-1.5 font-semibold',
                numero === indice && 'bg-azul text-blanco',
                numero < indice && 'bg-fondo-sutil text-texto',
                numero > indice && 'text-texto-tenue border-borde border border-dashed',
              )}
            >
              <span aria-hidden="true">{numero + 1}</span>
              {item.titulo}
            </span>
          </li>
        ))}
      </ol>

      {estado.errores.length > 0 && (
        <Alerta tono="atencion" titulo="Revisa tus respuestas">
          <ul className="flex flex-col gap-1">
            {estado.errores.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </Alerta>
      )}

      <fieldset className="flex flex-col gap-5 border-0 p-0">
        <legend className="text-titulo-4 mb-2 font-bold">{paso.titulo}</legend>
        {paso.descripcion && <p className="text-texto-suave -mt-1">{paso.descripcion}</p>}
        {paso.campos.map((campo) => dibujar(campo))}
      </fieldset>

      {/* Respuestas de los otros pasos: se envian, no se validan. */}
      {Object.entries(valores)
        .filter(([id]) => !idsDelPaso.has(id))
        .map(([id, valor]) =>
          typeof valor === 'boolean' ? (
            valor ? (
              <input key={id} type="hidden" name={id} value="si" />
            ) : null
          ) : valor === '' ? null : (
            <input key={id} type="hidden" name={id} value={valor} />
          ),
        )}

      {canal && <input type="hidden" name="canal" value={canal} />}

      {/*
        Trampa para envios automatizados: nadie lo ve ni lo alcanza con el
        tabulador, asi que si llega con texto el envio no lo escribio una
        persona. El limite de tres por minuto de la API cubre el resto.
      */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="sitio-web-inscripcion">No escribas aquí</label>
        <input
          id="sitio-web-inscripcion"
          type="text"
          name="sitioWeb"
          tabIndex={-1}
          autoComplete="off"
          defaultValue=""
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {indice > 0 && (
          <Boton variante="secundario" onClick={() => setIndice((actual) => actual - 1)}>
            Atrás
          </Boton>
        )}

        {esUltimo ? (
          <Boton
            type="submit"
            tamano="grande"
            disabled={enviando}
            onClick={() => {
              // Si el envio falla, lo escrito sigue en el estado del formulario;
              // el borrador se vuelve a guardar en el siguiente cambio.
              try {
                window.localStorage.removeItem(claveBorrador);
              } catch {
                // Sin almacenamiento no hay nada que limpiar.
              }
            }}
          >
            {enviando ? 'Enviando…' : 'Enviar mi inscripción'}
          </Boton>
        ) : (
          <Boton onClick={siguiente}>Siguiente</Boton>
        )}

        <p className="text-menor text-texto-tenue ml-auto">
          Paso {indice + 1} de {pasos.length}
        </p>
      </div>
    </form>
  );
}
