import type { Metadata } from 'next';
import { NOMBRE_TIPO_TRAYECTORIA, TIPOS_TRAYECTORIA, type Trayectoria } from '@plataforma/types';
import {
  BloqueDestacado,
  Contenedor,
  EncabezadoSeccion,
  IconoVerificado,
  Insignia,
  Seccion,
  Tarjeta,
  TarjetaCuerpo,
} from '@plataforma/ui';
import { BloquesContenido } from '../../../componentes/bloques-contenido';
import { CabeceraPagina } from '../../../componentes/cabecera-pagina';
import { CintaCta } from '../../../componentes/cinta-cta';
import { EstadoVacio } from '../../../componentes/estado-vacio';
import { ajustes, paginaPorSlug, trayectorias } from '../../../lib/contenido';

export const metadata: Metadata = {
  title: 'El programa',
  description:
    'Plan de estudios, trayectorias, rutas certificables y perfil profesional del pregrado en Ingeniería de Sistemas de la Universidad Icesi.',
};

/**
 * Pagina del programa.
 *
 * El cuerpo editable vive en la pagina de slug `programa`, que el panel puede
 * cambiar sin tocar codigo. Las trayectorias se agrupan por tipo para que el
 * plan se lea como lo que es: profundizacion, rutas certificables y optativas.
 */
export default async function PaginaPrograma() {
  const [configuracion, pagina, rutas] = await Promise.all([
    ajustes(),
    paginaPorSlug('programa'),
    trayectorias(),
  ]);

  const programa = configuracion.programa ?? {};

  const porTipo = TIPOS_TRAYECTORIA.map((tipo) => ({
    tipo,
    rutas: rutas.datos.filter((ruta) => ruta.tipo === tipo),
  })).filter((grupo) => grupo.rutas.length > 0);

  const fichaTecnica = [
    programa.titulo && { etiqueta: 'Título que otorga', valor: programa.titulo },
    programa.duracionSemestres && {
      etiqueta: 'Duración',
      valor: `${programa.duracionSemestres} semestres`,
    },
    programa.creditos && { etiqueta: 'Créditos', valor: `${programa.creditos}` },
    programa.snies && { etiqueta: 'Código SNIES', valor: programa.snies },
    programa.facultad && { etiqueta: 'Facultad', valor: programa.facultad },
    programa.acreditacion && { etiqueta: 'Acreditación', valor: programa.acreditacion },
  ].filter((fila): fila is { etiqueta: string; valor: string } => Boolean(fila));

  return (
    <>
      <CabeceraPagina
        antetitulo="Pregrado"
        titulo={pagina?.titulo ?? 'Ingeniería de Sistemas'}
        descripcion={
          pagina?.resumen ??
          'Un plan de estudios que combina fundamentos de computación, desarrollo de software, datos e inteligencia artificial, con trayectorias que cada estudiante elige según hacia dónde quiere profundizar.'
        }
        migas={[{ href: '/programa', etiqueta: 'El programa' }]}
      />

      <Seccion>
        <Contenedor className="grid gap-12 lg:grid-cols-[1.4fr_1fr] lg:items-start">
          <div className="flex flex-col gap-6">
            {pagina ? (
              <BloquesContenido contenido={pagina.bloques} />
            ) : (
              <>
                <p className="text-guia text-texto-suave">
                  Texto provisional. Esta sección se edita desde el panel de administración, en la
                  página con dirección <code className="text-menor">programa</code>, y acepta
                  párrafos, listas, citas, cifras y bloques destacados.
                </p>
                <p className="text-guia text-texto-suave">
                  Mientras el programa entrega los textos definitivos, el sitio muestra la ficha
                  técnica y las trayectorias cargadas en la base de datos.
                </p>
              </>
            )}
          </div>

          {fichaTecnica.length > 0 && (
            <aside className="lg:sticky lg:top-24">
              <Tarjeta>
                <TarjetaCuerpo className="gap-0">
                  <h2 className="text-titulo-4 mb-4 font-bold">Ficha técnica</h2>
                  <dl className="flex flex-col">
                    {fichaTecnica.map((fila) => (
                      <div
                        key={fila.etiqueta}
                        className="border-borde flex flex-col gap-0.5 border-b py-3 last:border-b-0"
                      >
                        <dt className="text-micro text-texto-tenue font-semibold tracking-wide uppercase">
                          {fila.etiqueta}
                        </dt>
                        <dd className="text-menor font-semibold">{fila.valor}</dd>
                      </div>
                    ))}
                  </dl>
                </TarjetaCuerpo>
              </Tarjeta>
            </aside>
          )}
        </Contenedor>
      </Seccion>

      <Seccion fondo="sutil">
        <Contenedor className="flex flex-col gap-10">
          <EncabezadoSeccion
            antetitulo="Plan de estudios"
            titulo="Trayectorias del programa"
            descripcion="Cada estudiante arma su perfil eligiendo entre estas trayectorias. Algunas dejan además una certificación."
          />

          {porTipo.length === 0 ? (
            <EstadoVacio
              titulo="Las trayectorias aún no están publicadas"
              descripcion="Se cargan desde el panel de administración y aparecen aquí al publicarse."
            />
          ) : (
            <div className="flex flex-col gap-12">
              {porTipo.map((grupo) => (
                <section key={grupo.tipo} className="flex flex-col gap-6">
                  <h3 className="text-titulo-3 font-extrabold">
                    {NOMBRE_TIPO_TRAYECTORIA[grupo.tipo]}
                  </h3>
                  <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {grupo.rutas.map((ruta: Trayectoria) => (
                      <li key={ruta.id}>
                        <Tarjeta className="h-full">
                          <TarjetaCuerpo className="gap-3">
                            <p className="text-titulo-4 font-bold">{ruta.nombre}</p>
                            <p className="text-menor text-texto-suave">{ruta.descripcion}</p>
                            {ruta.certificacion && (
                              <Insignia tono="verde" className="self-start">
                                <IconoVerificado className="size-3.5" />
                                {ruta.certificacion}
                              </Insignia>
                            )}
                          </TarjetaCuerpo>
                        </Tarjeta>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}

          <BloqueDestacado tono="amarillo" className="flex flex-col gap-2">
            <p className="text-titulo-4 font-extrabold">Contenido en construcción</p>
            <p>
              El plan de estudios semestre a semestre, el perfil profesional y los convenios
              internacionales se cargarán cuando el programa entregue la información definitiva.
            </p>
          </BloqueDestacado>
        </Contenedor>
      </Seccion>

      <CintaCta
        titulo="¿Te quedan dudas sobre el programa?"
        descripcion="Escríbenos y te ponemos en contacto con la dirección del programa."
        accion={{ href: '/contacto', etiqueta: 'Contáctanos' }}
      />
    </>
  );
}
