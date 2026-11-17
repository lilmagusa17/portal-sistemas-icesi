import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Entorno } from '../config/env.validation';

export type Mensaje = {
  para: string;
  asunto: string;
  html: string;
  texto: string;
};

/**
 * Envio de correo.
 *
 * En desarrollo (sin RESEND_API_KEY) escribe el mensaje en el log del servidor:
 * basta para seguir los enlaces de verificacion y recuperacion sin montar un
 * servidor de correo. En produccion usa la API HTTP de Resend.
 */
@Injectable()
export class CorreoService {
  private readonly logger = new Logger(CorreoService.name);

  constructor(private readonly config: ConfigService<Entorno, true>) {}

  async enviar(mensaje: Mensaje): Promise<void> {
    const apiKey = this.config.get('RESEND_API_KEY', { infer: true });
    const remitente = this.config.get('CORREO_REMITENTE', { infer: true });

    if (!apiKey) {
      this.logger.warn(
        [
          'RESEND_API_KEY no configurada: el correo no se envia, se registra aqui.',
          `Para: ${mensaje.para}`,
          `Asunto: ${mensaje.asunto}`,
          mensaje.texto,
        ].join('\n'),
      );
      return;
    }

    const respuesta = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: remitente,
        to: [mensaje.para],
        subject: mensaje.asunto,
        html: mensaje.html,
        text: mensaje.texto,
      }),
    });

    if (!respuesta.ok) {
      const detalle = await respuesta.text();
      this.logger.error(`Resend respondio ${respuesta.status}: ${detalle}`);
      throw new Error('No se pudo enviar el correo');
    }
  }

  async enviarVerificacion(para: string, nombre: string, enlace: string): Promise<void> {
    await this.enviar({
      para,
      asunto: 'Confirma tu correo | Ingeniería de Sistemas Icesi',
      texto: `Hola ${nombre}, confirma tu correo aquí: ${enlace}`,
      html: plantilla({
        titulo: 'Confirma tu correo',
        cuerpo: `Hola ${nombre}, falta un paso para activar tu cuenta.`,
        textoBoton: 'Confirmar correo',
        enlace,
        nota: 'Si no creaste esta cuenta, ignora este mensaje.',
      }),
    });
  }

  async enviarRecuperacion(para: string, nombre: string, enlace: string): Promise<void> {
    await this.enviar({
      para,
      asunto: 'Restablece tu contraseña | Ingeniería de Sistemas Icesi',
      texto: `Hola ${nombre}, restablece tu contraseña aquí: ${enlace}`,
      html: plantilla({
        titulo: 'Restablece tu contraseña',
        cuerpo: `Hola ${nombre}, puedes definir una contraseña nueva desde este enlace.`,
        textoBoton: 'Cambiar contraseña',
        enlace,
        nota: 'El enlace vence en una hora. Si no lo pediste, ignora este mensaje.',
      }),
    });
  }

  /** Acuse de recibo de una inscripcion. No promete admision, solo recepcion. */
  async enviarConfirmacionInscripcion(
    para: string,
    nombre: string,
    convocatoria: string,
  ): Promise<void> {
    const enlace = `${this.config.get('WEB_ORIGIN', { infer: true })}/aspirante`;

    await this.enviar({
      para,
      asunto: 'Recibimos tu inscripción | Ingeniería de Sistemas Icesi',
      texto: `${nombre}, recibimos tu inscripción para la convocatoria ${convocatoria}. Puedes seguirla en ${enlace}`,
      html: plantilla({
        titulo: 'Recibimos tu inscripción',
        cuerpo: `${nombre}, registramos tus datos para la convocatoria ${convocatoria}. El equipo de admisiones los revisa y te contacta.`,
        textoBoton: 'Ver el estado de mi inscripción',
        enlace,
        nota: 'Si no fuiste tú quien se inscribió, escríbenos y lo damos de baja.',
      }),
    });
  }

  /** Confirmacion de registro a un evento, con la fecha ya formateada. */
  async enviarConfirmacionEvento(
    para: string,
    nombre: string,
    evento: { titulo: string; slug: string; cuando: string; lugar: string | null },
  ): Promise<void> {
    const enlace = `${this.config.get('WEB_ORIGIN', { infer: true })}/eventos/${evento.slug}`;
    const donde = evento.lugar ? ` en ${evento.lugar}` : '';

    await this.enviar({
      para,
      asunto: `Tu registro a ${evento.titulo} | Ingeniería de Sistemas Icesi`,
      texto: `${nombre}, quedaste registrado en "${evento.titulo}", ${evento.cuando}${donde}. Detalles en ${enlace}`,
      html: plantilla({
        titulo: 'Quedaste registrado',
        cuerpo: `${nombre}, te esperamos en "${evento.titulo}", ${evento.cuando}${donde}.`,
        textoBoton: 'Ver el evento',
        enlace,
        nota: 'Si no puedes asistir, no tienes que hacer nada.',
      }),
    });
  }

  async enviarInvitacion(para: string, nombre: string, enlace: string): Promise<void> {
    await this.enviar({
      para,
      asunto: 'Tu acceso al portal | Ingeniería de Sistemas Icesi',
      texto: `Hola ${nombre}, activa tu acceso aquí: ${enlace}`,
      html: plantilla({
        titulo: 'Activa tu acceso',
        cuerpo: `Hola ${nombre}, el programa te creó una cuenta en el portal.`,
        textoBoton: 'Definir mi contraseña',
        enlace,
        nota: 'El enlace vence en siete días.',
      }),
    });
  }
}

/** Plantilla minima con los colores de marca. */
function plantilla({
  titulo,
  cuerpo,
  textoBoton,
  enlace,
  nota,
}: {
  titulo: string;
  cuerpo: string;
  textoBoton: string;
  enlace: string;
  nota: string;
}): string {
  return `<!doctype html>
<html lang="es">
  <body style="margin:0;background:#f6f6fa;font-family:'Plus Jakarta Sans',Arial,sans-serif;color:#000;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td align="center" style="padding:32px 16px;">
          <table role="presentation" width="100%" style="max-width:520px;background:#ffffff;border:1px solid #cecfd4;border-radius:8px;">
            <tr><td style="background:#5454e9;color:#ffffff;padding:24px;font-size:18px;font-weight:800;">Ingenieria de Sistemas</td></tr>
            <tr>
              <td style="padding:24px;text-align:left;line-height:1.7;">
                <h1 style="margin:0 0 12px;font-size:22px;">${titulo}</h1>
                <p style="margin:0 0 20px;">${cuerpo}</p>
                <a href="${enlace}" style="display:inline-block;background:#5454e9;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:4px;font-weight:600;">${textoBoton}</a>
                <p style="margin:20px 0 0;font-size:13px;color:#555;">${nota}</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
