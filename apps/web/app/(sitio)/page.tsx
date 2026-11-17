import Image from 'next/image';
import Link from 'next/link';
import { NOMBRE_TIPO_TRAYECTORIA } from '@plataforma/types';
import {
  Contenedor,
  EncabezadoSeccion,
  IconoCalendario,
  IconoFlechaDerecha,
  IconoImagen,
  IconoVerificado,
  Insignia,
  Seccion,
  Tarjeta,
  TarjetaCuerpo,
  cn,
  variantesBoton,
} from '@plataforma/ui';
import { CintaCta } from '../../componentes/cinta-cta';
import { EstadoVacio } from '../../componentes/estado-vacio';
import { TarjetaEvento } from '../../componentes/tarjeta-evento';
import { TarjetaGaleria } from '../../componentes/tarjeta-galeria';
import { TarjetaGraduado } from '../../componentes/tarjeta-graduado';
import { TarjetaNovedad } from '../../componentes/tarjeta-novedad';
import {
  ajustes,
  galerias,
  graduados,
  novedadesPublicadas,
  proximosEventos,
  trayectorias,
} from '../../lib/contenido';

/**
 * Pagina principal.
 *
 * Arma seis bloques con lo ultimo publicado. Todas las consultas salen en
 * paralelo: son independientes y la pagina no debe esperar en cadena. Cada
 * bloque sabe mostrarse vacio, porque en esta fase el contenido todavia es
 * provisional y el programa publicara de a poco.
 */
export default async function PaginaInicio() {
  const [configuracion, novedades, eventos, rutas, albumes, egresados] = await Promise.all([
    ajustes(),
    novedadesPublicadas(3),
    proximosEventos(3),
    trayectorias(),
    galerias(3),
    graduados(4, true),
  ]);

  const programa = configuracion.programa ?? {};

  const cifras = [
    programa.duracionSemestres && {
      cifra: `${programa.duracionSemestres}`,
      etiqueta: 'Semestres de duración',
    },
    programa.creditos && { cifra: `${programa.creditos}`, etiqueta: 'Créditos académicos' },
    programa.profundizacion && {
      cifra: programa.profundizacion,
      etiqueta: 'Profundización del programa',
    },
    programa.snies && { cifra: programa.snies, etiqueta: 'Código SNIES' },
  ].filter((cifra): cifra is { cifra: string; etiqueta: string } => Boolean(cifra));

  return (
    <>
      {/* ---------------------------------------------------------- portada */}
      <Seccion className="overflow-hidden pt-12 pb-0 sm:pt-16">
        <Contenedor className="grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
          <div className="flex flex-col items-start gap-6">
            {programa.acreditacion && (
              <Insignia tono="azul" className="gap-2">
                <IconoVerificado className="size-4" />
                {programa.acreditacion}
              </Insignia>
            )}
            <h1 className="text-titulo-1 sm:text-despliegue font-extrabold">
              Ingeniería de Sistemas
              <span className="text-morado block">para construir lo que viene</span>
            </h1>
            <p className="text-guia text-texto-suave max-w-xl">
              {programa.nombre ?? 'Pregrado en Ingeniería de Sistemas'} de la Universidad Icesi.
              Formamos ingenieras e ingenieros que diseñan software, analizan datos y llevan
              inteligencia artificial a problemas reales de las organizaciones.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/programa" className={variantesBoton({ tamano: 'grande' })}>
                Conoce el programa
              </Link>
              <Link
                href="/eventos"
                className={variantesBoton({ variante: 'secundario', tamano: 'grande' })}
              >
                Próximos eventos
              </Link>
            </div>
          </div>

          <div className="relative">
            {/* Imagen provisional: la foto del programa entra en la Fase 11. */}
            <Image
              src="/placeholders/portada-programa.svg"
              alt="Composición geométrica con los colores de la Universidad Icesi"
              width={960}
              height={720}
              priority
              unoptimized
              className="rounded-amplia h-auto w-full"
            />
          </div>
        </Contenedor>
      </Seccion>

      {/* ----------------------------------------------------------- cifras */}
      {cifras.length > 0 && (
        <Seccion className="py-12">
          <Contenedor>
            <dl className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {cifras.map((item) => (
                <div
                  key={item.etiqueta}
                  className="border-azul flex flex-col gap-1 border-t-4 pt-4"
                >
                  <dd className="text-titulo-3 font-extrabold">{item.cifra}</dd>
                  <dt className="text-menor text-texto-suave font-semibold">{item.etiqueta}</dt>
                </div>
              ))}
            </dl>
          </Contenedor>
        </Seccion>
      )}

      {/* ----------------------------------------------------- trayectorias */}
      <Seccion fondo="sutil">
        <Contenedor className="flex flex-col gap-10">
          <EncabezadoSeccion
            antetitulo="Plan de estudios"
            titulo="Trayectorias y rutas certificables"
            descripcion="El plan se arma por trayectorias: eliges hacia dónde profundizar y algunas rutas dejan además una certificación."
          />

          {rutas.datos.length === 0 ? (
            <EstadoVacio
              titulo="Todavía no hay trayectorias publicadas"
              descripcion="El programa está cargando la información del plan de estudios."
            />
          ) : (
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {rutas.datos.map((ruta) => (
                <li key={ruta.id}>
                  <Tarjeta className="h-full">
                    <TarjetaCuerpo className="gap-3">
                      <Insignia tono="verde">{NOMBRE_TIPO_TRAYECTORIA[ruta.tipo]}</Insignia>
                      <p className="text-titulo-4 font-bold">{ruta.nombre}</p>
                      <p className="text-menor text-texto-suave">{ruta.descripcion}</p>
                      {ruta.certificacion && (
                        <p className="text-menor inline-flex items-start gap-2 font-semibold">
                          <IconoVerificado className="text-azul mt-0.5 size-4" />
                          {ruta.certificacion}
                        </p>
                      )}
                    </TarjetaCuerpo>
                  </Tarjeta>
                </li>
              ))}
            </ul>
          )}

          <Link
            href="/programa"
            className={cn(variantesBoton({ variante: 'enlace' }), 'self-start')}
          >
            Ver el plan completo
          </Link>
        </Contenedor>
      </Seccion>

      {/* ---------------------------------------------------------- eventos */}
      <Seccion>
        <Contenedor className="flex flex-col gap-10">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <EncabezadoSeccion
              antetitulo="Agenda"
              titulo="Próximos eventos"
              descripcion="Charlas, open house y actividades abiertas a quienes quieran conocer el programa."
            />
            <Link
              href="/eventos"
              className={cn(variantesBoton({ variante: 'secundario' }), 'shrink-0')}
            >
              Toda la agenda
            </Link>
          </div>

          {eventos.datos.length === 0 ? (
            <EstadoVacio
              icono={<IconoCalendario className="size-8" />}
              titulo="No hay eventos programados"
              descripcion="Cuando el programa publique la próxima actividad aparecerá aquí."
            />
          ) : (
            <ul className="grid gap-6 lg:grid-cols-3">
              {eventos.datos.map((evento) => (
                <li key={evento.id}>
                  <TarjetaEvento evento={evento} />
                </li>
              ))}
            </ul>
          )}
        </Contenedor>
      </Seccion>

      {/* -------------------------------------------------------- novedades */}
      <Seccion fondo="sutil">
        <Contenedor className="flex flex-col gap-10">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <EncabezadoSeccion
              antetitulo="Novedades"
              titulo="Lo que está pasando en el programa"
              tituloEnAcento
            />
            <Link
              href="/novedades"
              className={cn(variantesBoton({ variante: 'secundario' }), 'shrink-0')}
            >
              Todas las novedades
            </Link>
          </div>

          {novedades.datos.length === 0 ? (
            <EstadoVacio
              titulo="Aún no hay novedades publicadas"
              descripcion="Las noticias del programa se publican desde el panel de administración."
            />
          ) : (
            <ul className="grid gap-6 lg:grid-cols-3">
              {novedades.datos.map((novedad, indice) => (
                <li key={novedad.id}>
                  <TarjetaNovedad novedad={novedad} prioridad={indice === 0} />
                </li>
              ))}
            </ul>
          )}
        </Contenedor>
      </Seccion>

      {/* ---------------------------------------------------------- galeria */}
      {albumes.datos.length > 0 && (
        <Seccion>
          <Contenedor className="flex flex-col gap-10">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <EncabezadoSeccion
                antetitulo="Galería"
                titulo="El programa en imágenes"
                descripcion="Laboratorios, proyectos de estudiantes y actividades del programa."
              />
              <Link
                href="/galeria"
                className={cn(variantesBoton({ variante: 'secundario' }), 'shrink-0')}
              >
                Ver la galería
                <IconoFlechaDerecha className="size-4" />
              </Link>
            </div>
            <ul className="grid gap-6 lg:grid-cols-3">
              {albumes.datos.map((album) => (
                <li key={album.id}>
                  <TarjetaGaleria galeria={album} />
                </li>
              ))}
            </ul>
          </Contenedor>
        </Seccion>
      )}

      {/* -------------------------------------------------------- graduados */}
      {egresados.datos.length > 0 && (
        <Seccion fondo="sutil">
          <Contenedor className="flex flex-col gap-10">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <EncabezadoSeccion
                antetitulo="Graduados"
                titulo="Dónde están nuestros egresados"
                descripcion="Perfiles de quienes se graduaron del programa y hoy trabajan en la industria."
              />
              <Link
                href="/graduados"
                className={cn(variantesBoton({ variante: 'secundario' }), 'shrink-0')}
              >
                Ver más perfiles
              </Link>
            </div>
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {egresados.datos.map((egresado) => (
                <li key={egresado.id}>
                  <TarjetaGraduado graduado={egresado} />
                </li>
              ))}
            </ul>
          </Contenedor>
        </Seccion>
      )}

      {albumes.datos.length === 0 && (
        <Seccion>
          <Contenedor>
            <EstadoVacio
              icono={<IconoImagen className="size-8" />}
              titulo="La galería está en construcción"
              descripcion="Las fotos y videos del programa se cargarán cuando el programa los entregue."
            />
          </Contenedor>
        </Seccion>
      )}

      <CintaCta
        titulo="¿Quieres estudiar Ingeniería de Sistemas en Icesi?"
        descripcion="Escríbenos y te contamos cómo es el programa, el plan de estudios y las fechas de admisión."
        accion={{ href: '/contacto', etiqueta: 'Contáctanos' }}
      />
    </>
  );
}
