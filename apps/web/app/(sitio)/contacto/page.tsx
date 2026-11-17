import type { Metadata } from 'next';
import {
  Alerta,
  Contenedor,
  IconoCorreo,
  IconoEnlaceExterno,
  IconoTelefono,
  IconoUbicacion,
  Tarjeta,
  TarjetaCuerpo,
  cn,
  variantesBoton,
} from '@plataforma/ui';
import { CabeceraPagina } from '../../../componentes/cabecera-pagina';
import { ENLACES_UNIVERSIDAD } from '../../../lib/rutas';
import { ajustes } from '../../../lib/contenido';

export const metadata: Metadata = {
  title: 'Contacto',
  description:
    'Datos de contacto del programa de Ingeniería de Sistemas de la Universidad Icesi: dirección, teléfono y correo.',
};

/**
 * Pagina de contacto.
 *
 * Solo muestra datos: el formulario de contacto no existe a proposito. Un
 * formulario mas serviria para recibir spam que para atender a nadie mientras
 * el cuestionario de inscripcion (Fase 6) no este montado, y el correo del
 * programa ya es un canal que alguien revisa.
 */
export default async function PaginaContacto() {
  const configuracion = await ajustes();
  const contacto = configuracion.contacto ?? {};
  const programa = configuracion.programa ?? {};

  return (
    <>
      <CabeceraPagina
        antetitulo="Contacto"
        titulo="Hablemos del programa"
        descripcion="Escríbenos si quieres conocer el plan de estudios, las fechas de admisión o visitar el campus."
        migas={[{ href: '/contacto', etiqueta: 'Contacto' }]}
      />

      <Contenedor className="grid gap-12 py-12 lg:grid-cols-2 sm:py-16">
        <div className="flex flex-col gap-6">
          <h2 className="text-titulo-3 font-extrabold">Datos del programa</h2>

          <dl className="flex flex-col gap-6">
            {contacto.email && (
              <div className="flex gap-4">
                <span className="text-azul mt-1 shrink-0" aria-hidden="true">
                  <IconoCorreo className="size-5" />
                </span>
                <div className="flex flex-col gap-1">
                  <dt className="text-micro text-texto-tenue font-semibold tracking-wide uppercase">
                    Correo
                  </dt>
                  <dd>
                    <a
                      href={`mailto:${contacto.email}`}
                      className="text-azul font-semibold underline-offset-4 hover:underline"
                    >
                      {contacto.email}
                    </a>
                  </dd>
                </div>
              </div>
            )}

            {contacto.telefono && (
              <div className="flex gap-4">
                <span className="text-azul mt-1 shrink-0" aria-hidden="true">
                  <IconoTelefono className="size-5" />
                </span>
                <div className="flex flex-col gap-1">
                  <dt className="text-micro text-texto-tenue font-semibold tracking-wide uppercase">
                    Teléfono
                  </dt>
                  <dd>
                    <a
                      href={`tel:${contacto.telefono.replace(/[^+\d]/g, '')}`}
                      className="font-semibold underline-offset-4 hover:underline"
                    >
                      {contacto.telefono}
                    </a>
                  </dd>
                </div>
              </div>
            )}

            {contacto.direccion && (
              <div className="flex gap-4">
                <span className="text-azul mt-1 shrink-0" aria-hidden="true">
                  <IconoUbicacion className="size-5" />
                </span>
                <div className="flex flex-col gap-1">
                  <dt className="text-micro text-texto-tenue font-semibold tracking-wide uppercase">
                    Dirección
                  </dt>
                  <dd className="font-semibold">{contacto.direccion}</dd>
                  {programa.facultad && (
                    <dd className="text-menor text-texto-suave">{programa.facultad}</dd>
                  )}
                </div>
              </div>
            )}
          </dl>

          {contacto.email && (
            <a
              href={`mailto:${contacto.email}?subject=${encodeURIComponent('Consulta sobre Ingeniería de Sistemas')}`}
              className={cn(variantesBoton({ tamano: 'grande' }), 'self-start')}
            >
              Escribir al programa
            </a>
          )}

          {!contacto.email && !contacto.telefono && (
            <Alerta tono="atencion" titulo="Datos de contacto sin cargar">
              Se editan desde el panel de administración, en la clave{' '}
              <code className="text-menor">contacto</code> de la configuración.
            </Alerta>
          )}
        </div>

        <div className="flex flex-col gap-6">
          <Tarjeta>
            <TarjetaCuerpo className="gap-4">
              <h2 className="text-titulo-4 font-bold">Admisiones</h2>
              <p className="text-menor text-texto-suave">
                El proceso de admisión lo gestiona la Universidad. En esta plataforma podrás dejar
                tus datos y responder el cuestionario de inscripción cuando esté publicado.
              </p>
              <ul className="flex flex-col gap-2">
                {ENLACES_UNIVERSIDAD.map((enlace) => (
                  <li key={enlace.href}>
                    <a
                      href={enlace.href}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="text-menor text-azul inline-flex items-start gap-1.5 font-semibold underline-offset-4 hover:underline"
                    >
                      {enlace.etiqueta}
                      <IconoEnlaceExterno className="mt-0.5 size-4 shrink-0" />
                    </a>
                  </li>
                ))}
              </ul>
            </TarjetaCuerpo>
          </Tarjeta>

          <Tarjeta>
            <TarjetaCuerpo className="gap-3">
              <h2 className="text-titulo-4 font-bold">Cómo llegar</h2>
              <p className="text-menor text-texto-suave">
                El campus queda en Pance, al sur de Cali. El mapa y las indicaciones de transporte
                se agregarán con el contenido definitivo.
              </p>
              <div
                className="bg-fondo-sutil border-borde rounded-media aspect-16/9 border border-dashed"
                aria-hidden="true"
              />
            </TarjetaCuerpo>
          </Tarjeta>
        </div>
      </Contenedor>
    </>
  );
}
