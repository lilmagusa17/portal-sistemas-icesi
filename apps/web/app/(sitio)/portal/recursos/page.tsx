import { Tarjeta, TarjetaCuerpo } from '@plataforma/ui';
import { EstadoVacio } from '../../../../componentes/estado-vacio';
import { recursosDelEstudiante } from '../../../../lib/portal';

/**
 * Enlaces a recursos.
 *
 * La lista la mantiene el programa desde el panel, en los ajustes del sitio.
 * Son direcciones de servicios que piden su propio ingreso (biblioteca, aula
 * virtual, mesa de ayuda): el portal solo las reune en un sitio, no guarda nada
 * detras de ellas.
 *
 * Abren en otra pestaña porque se vuelve a ellas: salir del portal para entrar
 * a la biblioteca y perder donde se estaba no ayuda.
 */
export default async function PaginaRecursosPortal() {
  const recursos = await recursosDelEstudiante();

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2 className="text-titulo-3 font-bold">Recursos</h2>
        <p className="text-texto-suave max-w-prose">
          Los servicios que usas en el día a día. Cada uno pide su propio ingreso.
        </p>
      </div>

      {recursos.length === 0 ? (
        <EstadoVacio
          titulo="Todavía no hay enlaces"
          descripcion="El programa los agrega desde el panel."
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {recursos.map((recurso) => (
            <li key={recurso.url}>
              <Tarjeta interactiva className="relative h-full">
                <TarjetaCuerpo className="gap-2">
                  <h3 className="text-titulo-4 font-bold">
                    <a
                      href={recurso.url}
                      target="_blank"
                      rel="noreferrer"
                      className="after:absolute after:inset-0 after:content-['']"
                    >
                      {recurso.titulo}
                    </a>
                  </h3>
                  {recurso.descripcion && (
                    <p className="text-menor text-texto-suave">{recurso.descripcion}</p>
                  )}
                  <p className="text-micro text-texto-tenue break-all">{recurso.url}</p>
                </TarjetaCuerpo>
              </Tarjeta>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
