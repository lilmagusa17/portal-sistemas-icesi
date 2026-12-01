'use client';

import type { AjustesSitio } from '@plataforma/types';
import { useActionState } from 'react';
import { AreaTexto, Boton, Campo } from '@plataforma/ui';
import { guardarAjustes } from '../../acciones/panel';
import { ESTADO_INICIAL_PANEL } from '../../acciones/estados';
import { MensajesPanel } from './mensajes';

/**
 * Datos del programa y del sitio.
 *
 * Son cuatro claves de configuracion (`contacto`, `redes`, `programa` y
 * `notificaciones`) en un solo formulario: para quien administra es "la ficha
 * del programa" y partirlo en cuatro pantallas solo reflejaria como quedo
 * guardado en la base.
 *
 * Todo esto lo lee el pie del sitio y la pagina del programa, que nunca lanzan
 * si falta un dato: dejar un campo vacio es una opcion valida, no un error.
 */
export function FormularioAjustes({ ajustes }: { ajustes: AjustesSitio }) {
  const [estado, accion, enviando] = useActionState(guardarAjustes, ESTADO_INICIAL_PANEL);
  // La `key` de cada campo cambia en cada intento fallido para remontarlo con lo
  // que se envio; el porque esta en `intento`, en acciones/estados.ts.
  const intento = estado.intento ?? 0;

  return (
    <form action={accion} className="flex flex-col gap-8">
      <MensajesPanel estado={estado} />

      <fieldset className="flex flex-col gap-5 border-0 p-0">
        <legend className="text-titulo-4 mb-2 font-bold">Contacto</legend>
        <Campo
          key={`direccion-${intento}`}
          etiqueta="Dirección"
          name="direccion"
          defaultValue={estado.valores?.['direccion'] ?? ajustes.contacto?.direccion ?? ''}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <Campo
            key={`telefono-${intento}`}
            etiqueta="Teléfono"
            name="telefono"
            defaultValue={estado.valores?.['telefono'] ?? ajustes.contacto?.telefono ?? ''}
          />
          <Campo
            key={`email-${intento}`}
            etiqueta="Correo"
            name="email"
            type="email"
            defaultValue={estado.valores?.['email'] ?? ajustes.contacto?.email ?? ''}
          />
        </div>
      </fieldset>

      <fieldset className="border-borde flex flex-col gap-5 border-t p-0 pt-6">
        <legend className="text-titulo-4 mb-2 font-bold">Redes</legend>
        <p className="text-menor text-texto-suave -mt-2">
          Direcciones completas. Las que se dejen vacías no aparecen en el pie del sitio.
        </p>
        <div className="grid gap-5 sm:grid-cols-3">
          <Campo
            key={`instagram-${intento}`}
            etiqueta="Instagram"
            name="instagram"
            type="url"
            defaultValue={estado.valores?.['instagram'] ?? ajustes.redes?.instagram ?? ''}
          />
          <Campo
            key={`linkedin-${intento}`}
            etiqueta="LinkedIn"
            name="linkedin"
            type="url"
            defaultValue={estado.valores?.['linkedin'] ?? ajustes.redes?.linkedin ?? ''}
          />
          <Campo
            key={`youtube-${intento}`}
            etiqueta="YouTube"
            name="youtube"
            type="url"
            defaultValue={estado.valores?.['youtube'] ?? ajustes.redes?.youtube ?? ''}
          />
        </div>
      </fieldset>

      <fieldset className="border-borde flex flex-col gap-5 border-t p-0 pt-6">
        <legend className="text-titulo-4 mb-2 font-bold">Ficha del programa</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Campo
            key={`nombre-${intento}`}
            etiqueta="Nombre del programa"
            name="nombre"
            defaultValue={estado.valores?.['nombre'] ?? ajustes.programa?.nombre ?? ''}
          />
          <Campo
            key={`profundizacion-${intento}`}
            etiqueta="Profundización"
            name="profundizacion"
            defaultValue={
              estado.valores?.['profundizacion'] ?? ajustes.programa?.profundizacion ?? ''
            }
          />
          <Campo
            key={`snies-${intento}`}
            etiqueta="Código SNIES"
            name="snies"
            defaultValue={estado.valores?.['snies'] ?? ajustes.programa?.snies ?? ''}
          />
          <Campo
            key={`tituloOtorgado-${intento}`}
            etiqueta="Título otorgado"
            name="tituloOtorgado"
            defaultValue={estado.valores?.['tituloOtorgado'] ?? ajustes.programa?.titulo ?? ''}
          />
          <Campo
            key={`duracionSemestres-${intento}`}
            etiqueta="Duración en semestres"
            name="duracionSemestres"
            type="number"
            min={1}
            defaultValue={
              estado.valores?.['duracionSemestres'] ?? ajustes.programa?.duracionSemestres ?? ''
            }
          />
          <Campo
            key={`creditos-${intento}`}
            etiqueta="Créditos"
            name="creditos"
            type="number"
            min={1}
            defaultValue={estado.valores?.['creditos'] ?? ajustes.programa?.creditos ?? ''}
          />
          <Campo
            key={`acreditacion-${intento}`}
            etiqueta="Acreditación"
            name="acreditacion"
            defaultValue={estado.valores?.['acreditacion'] ?? ajustes.programa?.acreditacion ?? ''}
          />
          <Campo
            key={`facultad-${intento}`}
            etiqueta="Facultad"
            name="facultad"
            defaultValue={estado.valores?.['facultad'] ?? ajustes.programa?.facultad ?? ''}
          />
        </div>
      </fieldset>

      <fieldset className="border-borde flex flex-col gap-5 border-t p-0 pt-6">
        <legend className="text-titulo-4 mb-2 font-bold">Avisos por correo</legend>
        {/*
          Este campo es el que mas se nota: un correo mal escrito aqui es el
          unico error que este formulario comprueba por si mismo, antes de
          llamar a la API, asi que es el camino por el que mas veces se va a
          volver con la lista a medio escribir.
        */}
        <AreaTexto
          key={`avisosRegistros-${intento}`}
          etiqueta="Registros a eventos"
          name="avisosRegistros"
          rows={3}
          ayuda="Un correo por línea. Cada vez que alguien se registra a una actividad, estas direcciones reciben el aviso con sus datos. Vacío significa que no se avisa a nadie."
          placeholder={'director@icesi.edu.co\nasistente@icesi.edu.co'}
          defaultValue={
            estado.valores?.['avisosRegistros'] ??
            (ajustes.notificaciones?.registrosEventos ?? []).join('\n')
          }
        />
        <p className="text-menor text-texto-suave -mt-2">
          Estas direcciones no se publican en el sitio: solo las ve quien administra.
        </p>
      </fieldset>

      <div className="border-borde flex flex-wrap items-center gap-3 border-t pt-6">
        <Boton type="submit" disabled={enviando}>
          {enviando ? 'Guardando…' : 'Guardar ajustes'}
        </Boton>
      </div>
    </form>
  );
}
