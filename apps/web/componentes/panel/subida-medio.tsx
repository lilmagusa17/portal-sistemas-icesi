'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { Boton, Campo } from '@plataforma/ui';
import { permisoDeSubida, registrarMedioSubido } from '../../acciones/panel';
import { ESTADO_INICIAL_PANEL, type EstadoPanel } from '../../acciones/estados';
import { MensajesPanel } from './mensajes';

/**
 * Subida de un archivo a la biblioteca.
 *
 * El archivo va del navegador a Cloudinary sin pasar por el servidor de Next
 * ni por la API: lo unico que viaja a la API es la firma que autoriza esa
 * subida, antes, y la ficha del archivo, despues. Un video de clase de
 * trescientos megas no tiene por que atravesar dos servidores propios.
 *
 * Por que no es un `<form action={...}>` como el resto del panel: entre apretar
 * el boton y guardar la fila hay dos viajes a servicios distintos, y el de en
 * medio es el que tarda. Una accion de servidor sola no puede informar de ese
 * progreso. Lo que si se mantiene es la regla: la fila la escribe una accion de
 * servidor, nunca `fetch` a la API desde el navegador.
 *
 * El texto alternativo se pide antes de subir, no despues. Pedirlo despues
 * seria invitar a dejarlo en blanco, y el modelo `Medio` no acepta un archivo
 * sin descripcion.
 */

/** Tope de tamano. Cloudinary rechaza mas, y conviene decirlo antes de subir. */
const MAXIMO_BYTES = 100 * 1024 * 1024;

type RespuestaCloudinary = {
  secure_url?: string;
  public_id?: string;
  width?: number;
  height?: number;
  bytes?: number;
  duration?: number;
  error?: { message?: string };
};

export function SubidaMedio() {
  const router = useRouter();
  const formulario = useRef<HTMLFormElement>(null);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [progreso, setProgreso] = useState<number | null>(null);
  const [estado, setEstado] = useState<EstadoPanel>(ESTADO_INICIAL_PANEL);

  const subiendo = progreso !== null;

  function avisar(...errores: string[]) {
    setEstado({ errores, listo: null });
  }

  function elegir(evento: React.ChangeEvent<HTMLInputElement>) {
    const elegido = evento.target.files?.[0] ?? null;
    setEstado(ESTADO_INICIAL_PANEL);

    if (elegido && elegido.size > MAXIMO_BYTES) {
      setArchivo(null);
      avisar(`El archivo pesa ${megas(elegido.size)} MB y el tope son 100 MB.`);
      evento.target.value = '';
      return;
    }

    setArchivo(elegido);
  }

  async function enviar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!archivo || subiendo) return;

    const datos = new FormData(evento.currentTarget);
    const alt = String(datos.get('alt') ?? '').trim();
    if (alt.length < 3) {
      avisar('Describe la imagen o el video: el texto alternativo es obligatorio.');
      return;
    }

    setEstado(ESTADO_INICIAL_PANEL);
    setProgreso(0);

    try {
      const permiso = await permisoDeSubida();
      if (!permiso.habilitada) {
        avisar('La subida directa no está configurada en este servidor.');
        return;
      }

      const esVideo = archivo.type.startsWith('video/');

      const aCloudinary = new FormData();
      aCloudinary.append('file', archivo);
      aCloudinary.append('api_key', permiso.apiKey);
      aCloudinary.append('timestamp', String(permiso.timestamp));
      aCloudinary.append('signature', permiso.firma);
      // La carpeta va firmada: mandar otra haria que Cloudinary rechace la
      // subida, que es justo lo que se quiere.
      aCloudinary.append('folder', permiso.carpeta);

      const subido = await subirConProgreso(
        `https://api.cloudinary.com/v1_1/${permiso.cloudName}/${esVideo ? 'video' : 'image'}/upload`,
        aCloudinary,
        setProgreso,
      );

      if (!subido.secure_url || !subido.public_id) {
        avisar(subido.error?.message ?? 'Cloudinary no aceptó el archivo.');
        return;
      }

      const ficha = new FormData();
      ficha.set('url', subido.secure_url);
      ficha.set('publicId', subido.public_id);
      ficha.set('tipo', esVideo ? 'VIDEO' : 'IMAGEN');
      ficha.set('alt', alt);
      ficha.set('credito', String(datos.get('credito') ?? ''));
      if (subido.width) ficha.set('ancho', String(subido.width));
      if (subido.height) ficha.set('alto', String(subido.height));
      if (subido.bytes) ficha.set('bytes', String(subido.bytes));
      if (subido.duration) ficha.set('duracionSegundos', String(Math.round(subido.duration)));

      const registro = await registrarMedioSubido(ESTADO_INICIAL_PANEL, ficha);

      if (registro.errores.length > 0) {
        // El archivo quedo en Cloudinary pero sin ficha. Se dice, porque si no
        // reaparece como un archivo huerfano que nadie sabe de donde salio.
        avisar(
          ...registro.errores,
          'El archivo se subió pero no quedó en la biblioteca. Vuelve a intentarlo.',
        );
        return;
      }

      setEstado({ errores: [], listo: registro.listo ?? 'Archivo subido.' });
      setArchivo(null);
      formulario.current?.reset();
      router.refresh();
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No pudimos subir el archivo.');
    } finally {
      setProgreso(null);
    }
  }

  return (
    <form ref={formulario} onSubmit={enviar} className="flex flex-col gap-5">
      <MensajesPanel estado={estado} />

      <div className="flex flex-col gap-2">
        <label htmlFor="archivo-medio" className="text-menor font-semibold">
          Imagen o video
        </label>
        <input
          id="archivo-medio"
          name="archivo"
          type="file"
          accept="image/*,video/*"
          required
          onChange={elegir}
          disabled={subiendo}
          className="text-menor file:rounded-sutil file:border-azul file:text-azul hover:file:bg-fondo-sutil file:mr-3 file:border file:px-3 file:py-1.5 file:font-semibold"
        />
        <p className="text-micro text-texto-tenue">
          JPG, PNG, WebP o MP4, hasta 100 MB.
          {archivo && ` Elegido: ${archivo.name} (${megas(archivo.size)} MB).`}
        </p>
      </div>

      <Campo
        etiqueta="Texto alternativo"
        name="alt"
        required
        minLength={3}
        maxLength={300}
        disabled={subiendo}
        ayuda="Describe lo que se ve, para quien no puede verlo. Obligatorio."
      />

      <Campo
        etiqueta="Créditos"
        name="credito"
        maxLength={200}
        disabled={subiendo}
        ayuda="Quién tomó la foto o grabó el video. Opcional."
      />

      {subiendo && (
        <div className="flex flex-col gap-2">
          {/*
            `progress` nativo: ya lo anuncian los lectores de pantalla y no
            necesita una barra pintada a mano.
          */}
          <label htmlFor="progreso-subida" className="text-menor font-semibold">
            Subiendo… {progreso}%
          </label>
          <progress id="progreso-subida" max={100} value={progreso} className="w-full" />
        </div>
      )}

      <Boton type="submit" disabled={subiendo || !archivo}>
        {subiendo ? 'Subiendo…' : 'Subir archivo'}
      </Boton>
    </form>
  );
}

/**
 * Sube con `XMLHttpRequest` y no con `fetch`.
 *
 * No es nostalgia: `fetch` todavia no informa del progreso de subida en los
 * navegadores, y subir un video de cien megas sin ninguna senal de avance se
 * ve igual que una pagina colgada.
 */
function subirConProgreso(
  url: string,
  datos: FormData,
  alAvanzar: (porcentaje: number) => void,
): Promise<RespuestaCloudinary> {
  return new Promise((resolver, rechazar) => {
    const peticion = new XMLHttpRequest();
    peticion.open('POST', url);

    peticion.upload.addEventListener('progress', (evento) => {
      if (evento.lengthComputable) {
        alAvanzar(Math.round((evento.loaded / evento.total) * 100));
      }
    });

    peticion.addEventListener('load', () => {
      try {
        resolver(JSON.parse(peticion.responseText) as RespuestaCloudinary);
      } catch {
        rechazar(new Error('Cloudinary respondió algo que no entendemos.'));
      }
    });

    peticion.addEventListener('error', () =>
      rechazar(new Error('Se cortó la conexión con Cloudinary.')),
    );
    peticion.addEventListener('abort', () => rechazar(new Error('Subida cancelada.')));

    peticion.send(datos);
  });
}

function megas(bytes: number): string {
  return (bytes / (1024 * 1024)).toFixed(1);
}
