import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { NOMBRE_MODALIDAD } from '@plataforma/types';
import {
  Alerta,
  Contenedor,
  IconoCalendario,
  IconoEnlaceExterno,
  IconoReloj,
  IconoUbicacion,
  IconoUsuario,
  Insignia,
  Tarjeta,
  TarjetaCuerpo,
  cn,
  variantesBoton,
} from '@plataforma/ui';
import { BloquesContenido } from '../../../../componentes/bloques-contenido';
import { CabeceraPagina } from '../../../../componentes/cabecera-pagina';
import { MedioImagen } from '../../../../componentes/medio-imagen';
import { RegistroEvento } from '../../../../componentes/registro-evento';
import { cupoRestante } from '../../../../componentes/tarjeta-evento';
import { eventoPorSlug } from '../../../../lib/contenido';
import { esFutura, fechaLarga, franjaEvento } from '../../../../lib/formato';

type Parametros = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Parametros): Promise<Metadata> {
  const { slug } = await params;
  const evento = await eventoPorSlug(slug);
  if (!evento) return { title: 'Evento no encontrado' };

  return {
    title: evento.titulo,
    description: evento.resumen ?? `Evento del programa el ${fechaLarga(evento.inicioEn)}.`,
  };
}

/**
 * Detalle de un evento.
 *
 * El registro se hace aqui mismo: con cuenta basta un boton y sin cuenta se
 * piden nombre, correo y la autorizacion de tratamiento de datos. Si el evento
 * tiene `enlaceExterno` (una charla que inscribe la Universidad, por ejemplo)
 * ese enlace manda y no se ofrece el formulario propio.
 */
export default async function PaginaEvento({ params }: Parametros) {
  const { slug } = await params;
  const evento = await eventoPorSlug(slug);
  if (!evento) notFound();

  const restante = cupoRestante(evento);
  const proximo = esFutura(evento.inicioEn);

  type FilaDato = { icono: ReactNode; etiqueta: string; valor: string };

  // Las filas opcionales se extienden con `...[]` en vez de filtrarse: asi el
  // arreglo nace con el tipo correcto y no hace falta un predicado de tipo.
  const datos: FilaDato[] = [
    {
      icono: <IconoCalendario className="size-5" />,
      etiqueta: 'Cuándo',
      valor: franjaEvento(evento.inicioEn, evento.finEn),
    },
    ...(evento.lugar
      ? [{ icono: <IconoUbicacion className="size-5" />, etiqueta: 'Dónde', valor: evento.lugar }]
      : []),
    {
      icono: <IconoReloj className="size-5" />,
      etiqueta: 'Modalidad',
      valor: NOMBRE_MODALIDAD[evento.modalidad],
    },
    ...(restante !== null
      ? [
          {
            icono: <IconoUsuario className="size-5" />,
            etiqueta: 'Cupo',
            valor: restante === 0 ? 'Cupo lleno' : `${restante} lugares disponibles`,
          },
        ]
      : []),
  ];

  return (
    <>
      <CabeceraPagina
        antetitulo={proximo ? 'Próximo evento' : 'Evento realizado'}
        titulo={evento.titulo}
        descripcion={evento.resumen ?? undefined}
        migas={[{ href: '/eventos', etiqueta: 'Eventos' }]}
        acciones={
          <>
            <Insignia tono="morado">{NOMBRE_MODALIDAD[evento.modalidad]}</Insignia>
            <Insignia tono="neutro">{fechaLarga(evento.inicioEn)}</Insignia>
          </>
        }
      />

      <Contenedor className="grid gap-12 py-12 lg:grid-cols-[1.4fr_1fr] lg:items-start sm:py-16">
        <div className="flex flex-col gap-8">
          {evento.portada && (
            <MedioImagen
              medio={evento.portada}
              prioridad
              tamanos="(min-width: 1024px) 48rem, 100vw"
              className="rounded-amplia"
            />
          )}
          <BloquesContenido contenido={evento.descripcion} />
        </div>

        <aside className="flex flex-col gap-6 lg:sticky lg:top-24">
          <Tarjeta>
            <TarjetaCuerpo className="gap-5">
              <h2 className="text-titulo-4 font-bold">Datos del evento</h2>
              <dl className="flex flex-col gap-4">
                {datos.map((fila) => (
                  <div key={fila.etiqueta} className="flex gap-3">
                    <span className="text-azul mt-0.5 shrink-0" aria-hidden="true">
                      {fila.icono}
                    </span>
                    <div className="flex flex-col">
                      <dt className="text-micro text-texto-tenue font-semibold tracking-wide uppercase">
                        {fila.etiqueta}
                      </dt>
                      <dd className="text-menor font-semibold">{fila.valor}</dd>
                    </div>
                  </div>
                ))}
              </dl>

              {!proximo ? (
                <Alerta tono="informacion">Este evento ya se realizó.</Alerta>
              ) : restante === 0 ? (
                <Alerta tono="atencion">
                  El cupo está completo. Escríbenos y te avisamos del siguiente.
                </Alerta>
              ) : evento.enlaceExterno ? (
                <a
                  href={evento.enlaceExterno}
                  target="_blank"
                  rel="noreferrer noopener"
                  className={cn(variantesBoton({ ancho: 'completo' }))}
                >
                  Registrarme
                  <IconoEnlaceExterno className="size-4" />
                </a>
              ) : (
                <div className="border-borde flex flex-col gap-4 border-t pt-5">
                  <h3 className="text-titulo-4 font-bold">Regístrate</h3>
                  <RegistroEvento slug={evento.slug} />
                </div>
              )}
            </TarjetaCuerpo>
          </Tarjeta>

          <Link href="/eventos" className={variantesBoton({ variante: 'enlace' })}>
            Ver toda la agenda
          </Link>
        </aside>
      </Contenedor>
    </>
  );
}
