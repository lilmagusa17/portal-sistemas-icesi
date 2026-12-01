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
/** Una fila de la ficha: icono en la primera columna, texto en la segunda. */
const FILA_CONTACTO = 'grid grid-cols-[auto_1fr] items-start gap-x-4 gap-y-1';
const ICONO_CONTACTO = 'text-azul row-span-2 mt-1 shrink-0';
const TERMINO_CONTACTO = 'text-micro text-texto-tenue font-semibold tracking-wide uppercase';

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

          {/*
            Una lista de definiciones admite envolver cada par en un `div`,
            pero solo en uno: con dos niveles de `div` el `dt` deja de contar
            como hijo de la lista y un lector de pantalla ya no la anuncia como
            tal. Por eso la fila es una retícula y no dos cajas anidadas: el
            icono ocupa la primera columna y el término y su valor van en la
            segunda, sin envoltura de por medio.
          */}
          <dl className="flex flex-col gap-6">
            {contacto.email && (
              <div className={FILA_CONTACTO}>
                <span className={ICONO_CONTACTO} aria-hidden="true">
                  <IconoCorreo className="size-5" />
                </span>
                <dt className={TERMINO_CONTACTO}>Correo</dt>
                <dd className="col-start-2">
                  <a
                    href={`mailto:${contacto.email}`}
                    className="text-azul font-semibold underline-offset-4 hover:underline"
                  >
                    {contacto.email}
                  </a>
                </dd>
              </div>
            )}

            {contacto.telefono && (
              <div className={FILA_CONTACTO}>
                <span className={ICONO_CONTACTO} aria-hidden="true">
                  <IconoTelefono className="size-5" />
                </span>
                <dt className={TERMINO_CONTACTO}>Teléfono</dt>
                <dd className="col-start-2">
                  <a
                    href={`tel:${contacto.telefono.replace(/[^+\d]/g, '')}`}
                    className="font-semibold underline-offset-4 hover:underline"
                  >
                    {contacto.telefono}
                  </a>
                </dd>
              </div>
            )}

            {contacto.direccion && (
              <div className={FILA_CONTACTO}>
                <span className={ICONO_CONTACTO} aria-hidden="true">
                  <IconoUbicacion className="size-5" />
                </span>
                <dt className={TERMINO_CONTACTO}>Dirección</dt>
                <dd className="col-start-2 font-semibold">{contacto.direccion}</dd>
                {programa.facultad && (
                  <dd className="text-menor text-texto-suave col-start-2">{programa.facultad}</dd>
                )}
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
