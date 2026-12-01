import { createHash } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Entorno } from '../../config/env.validation';

/**
 * Subida firmada a Cloudinary.
 *
 * El archivo no pasa por esta API: el navegador lo manda directo a Cloudinary
 * con una firma que se pide aqui. Son tres razones:
 *
 * 1. Un video de clase pesa cientos de megas. Pasarlo por el servidor de Nest
 *    es ocupar su memoria y su ancho de banda para nada.
 * 2. Cloudinary ya resuelve reanudar una subida cortada; reimplementarlo seria
 *    trabajo que no hay por que hacer.
 * 3. La clave secreta no sale de aqui. Lo que viaja al navegador es una firma
 *    de un solo uso sobre parametros concretos: quien la intercepte no puede
 *    subir a otra carpeta ni cambiar las opciones firmadas.
 *
 * Sin las variables de Cloudinary el servicio queda apagado y la biblioteca
 * sigue funcionando registrando archivos ya alojados por URL. Es lo que
 * permite trabajar en local, y lo que mantiene el sitio en pie si un dia se
 * cambia de proveedor.
 */

/** Lo que el navegador necesita para subir un archivo sin ver la clave. */
export type FirmaDeSubida = {
  cloudName: string;
  apiKey: string;
  carpeta: string;
  timestamp: number;
  firma: string;
};

export type EstadoDeSubida = { habilitada: false } | ({ habilitada: true } & FirmaDeSubida);

@Injectable()
export class CloudinaryService {
  private readonly log = new Logger(CloudinaryService.name);

  constructor(private readonly config: ConfigService<Entorno, true>) {}

  get habilitada(): boolean {
    return Boolean(this.cloudName && this.apiKey && this.apiSecret);
  }

  private get cloudName(): string | undefined {
    return this.config.get('CLOUDINARY_CLOUD_NAME', { infer: true });
  }

  private get apiKey(): string | undefined {
    return this.config.get('CLOUDINARY_API_KEY', { infer: true });
  }

  private get apiSecret(): string | undefined {
    return this.config.get('CLOUDINARY_API_SECRET', { infer: true });
  }

  private get carpeta(): string {
    return this.config.get('CLOUDINARY_CARPETA', { infer: true });
  }

  /**
   * Firma para una subida.
   *
   * Solo se firma la carpeta y la marca de tiempo. Cualquier otro parametro
   * que el navegador agregue —un recorte, una transformacion— Cloudinary lo
   * rechaza porque no entra en la firma: por eso la carpeta no se recibe del
   * cliente, se decide aqui.
   */
  firmar(): EstadoDeSubida {
    if (!this.habilitada) return { habilitada: false };

    const timestamp = Math.floor(Date.now() / 1000);
    const carpeta = this.carpeta;

    return {
      habilitada: true,
      cloudName: this.cloudName!,
      apiKey: this.apiKey!,
      carpeta,
      timestamp,
      firma: this.firmaDe({ folder: carpeta, timestamp }),
    };
  }

  /**
   * Borra el archivo en Cloudinary.
   *
   * Devuelve si se borro de verdad. Que falle no puede impedir borrar la fila
   * en la base: quedaria un registro apuntando a un archivo que nadie puede
   * quitar desde el panel. Lo contrario —un archivo huerfano en Cloudinary—
   * cuesta unos centavos y se limpia desde su consola.
   */
  async eliminar(publicId: string, tipo: 'image' | 'video'): Promise<boolean> {
    if (!this.habilitada) return false;

    const timestamp = Math.floor(Date.now() / 1000);
    const cuerpo = new URLSearchParams({
      public_id: publicId,
      timestamp: String(timestamp),
      api_key: this.apiKey!,
      signature: this.firmaDe({ public_id: publicId, timestamp }),
    });

    try {
      const respuesta = await fetch(
        `https://api.cloudinary.com/v1_1/${this.cloudName}/${tipo}/destroy`,
        { method: 'POST', body: cuerpo },
      );

      if (!respuesta.ok) {
        this.log.warn(`Cloudinary respondio ${respuesta.status} al borrar ${publicId}`);
        return false;
      }

      const datos = (await respuesta.json()) as { result?: string };
      return datos.result === 'ok';
    } catch (error) {
      this.log.warn(`No se pudo borrar ${publicId} en Cloudinary: ${mensaje(error)}`);
      return false;
    }
  }

  /**
   * Firma de Cloudinary: SHA-1 de los parametros ordenados por nombre,
   * concatenados como `clave=valor` con `&`, seguidos de la clave secreta.
   */
  private firmaDe(parametros: Record<string, string | number>): string {
    const cadena = Object.keys(parametros)
      .sort()
      .map((clave) => `${clave}=${parametros[clave]}`)
      .join('&');

    return createHash('sha1').update(`${cadena}${this.apiSecret!}`).digest('hex');
  }
}

function mensaje(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
