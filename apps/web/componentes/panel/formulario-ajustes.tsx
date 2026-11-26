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

  return (
    <form action={accion} className="flex flex-col gap-8">
      <MensajesPanel estado={estado} />

      <fieldset className="flex flex-col gap-5 border-0 p-0">
        <legend className="text-titulo-4 mb-2 font-bold">Contacto</legend>
        <Campo
          etiqueta="Dirección"
          name="direccion"
          defaultValue={ajustes.contacto?.direccion ?? ''}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <Campo
            etiqueta="Teléfono"
            name="telefono"
            defaultValue={ajustes.contacto?.telefono ?? ''}
          />
          <Campo
            etiqueta="Correo"
            name="email"
            type="email"
            defaultValue={ajustes.contacto?.email ?? ''}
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
            etiqueta="Instagram"
            name="instagram"
            type="url"
            defaultValue={ajustes.redes?.instagram ?? ''}
          />
          <Campo
            etiqueta="LinkedIn"
            name="linkedin"
            type="url"
            defaultValue={ajustes.redes?.linkedin ?? ''}
          />
          <Campo
            etiqueta="YouTube"
            name="youtube"
            type="url"
            defaultValue={ajustes.redes?.youtube ?? ''}
          />
        </div>
      </fieldset>

      <fieldset className="border-borde flex flex-col gap-5 border-t p-0 pt-6">
        <legend className="text-titulo-4 mb-2 font-bold">Ficha del programa</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Campo
            etiqueta="Nombre del programa"
            name="nombre"
            defaultValue={ajustes.programa?.nombre ?? ''}
          />
          <Campo
            etiqueta="Profundización"
            name="profundizacion"
            defaultValue={ajustes.programa?.profundizacion ?? ''}
          />
          <Campo
            etiqueta="Código SNIES"
            name="snies"
            defaultValue={ajustes.programa?.snies ?? ''}
          />
          <Campo
            etiqueta="Título otorgado"
            name="tituloOtorgado"
            defaultValue={ajustes.programa?.titulo ?? ''}
          />
          <Campo
            etiqueta="Duración en semestres"
            name="duracionSemestres"
            type="number"
            min={1}
            defaultValue={ajustes.programa?.duracionSemestres ?? ''}
          />
          <Campo
            etiqueta="Créditos"
            name="creditos"
            type="number"
            min={1}
            defaultValue={ajustes.programa?.creditos ?? ''}
          />
          <Campo
            etiqueta="Acreditación"
            name="acreditacion"
            defaultValue={ajustes.programa?.acreditacion ?? ''}
          />
          <Campo
            etiqueta="Facultad"
            name="facultad"
            defaultValue={ajustes.programa?.facultad ?? ''}
          />
        </div>
      </fieldset>

      <fieldset className="border-borde flex flex-col gap-5 border-t p-0 pt-6">
        <legend className="text-titulo-4 mb-2 font-bold">Avisos por correo</legend>
        <AreaTexto
          etiqueta="Registros a eventos"
          name="avisosRegistros"
          rows={3}
          ayuda="Un correo por línea. Cada vez que alguien se registra a una actividad, estas direcciones reciben el aviso con sus datos. Vacío significa que no se avisa a nadie."
          placeholder={'director@icesi.edu.co\nasistente@icesi.edu.co'}
          defaultValue={(ajustes.notificaciones?.registrosEventos ?? []).join('\n')}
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
