import type { Metadata } from 'next';
import { Contenedor, EncabezadoSeccion, IconoCalendario, Seccion } from '@plataforma/ui';
import { CabeceraPagina } from '../../../componentes/cabecera-pagina';
import { EstadoVacio } from '../../../componentes/estado-vacio';
import { TarjetaEvento } from '../../../componentes/tarjeta-evento';
import { eventosPasados, proximosEventos } from '../../../lib/contenido';

export const metadata: Metadata = {
  title: 'Eventos',
  description:
    'Agenda de charlas, open house y actividades del programa de Ingeniería de Sistemas de la Universidad Icesi.',
};

/**
 * Agenda del programa: primero lo que viene, despues lo ya realizado.
 *
 * Son dos endpoints distintos (`/eventos` y `/eventos/pasados`) porque el orden
 * tambien cambia: lo proximo va del mas cercano al mas lejano y lo pasado del
 * mas reciente hacia atras.
 */
export default async function PaginaEventos() {
  const [proximos, pasados] = await Promise.all([proximosEventos(12), eventosPasados(6)]);

  return (
    <>
      <CabeceraPagina
        antetitulo="Agenda"
        titulo="Eventos del programa"
        descripcion="Charlas, open house, muestras de proyectos y actividades abiertas. La entrada es libre salvo donde se indique cupo."
        migas={[{ href: '/eventos', etiqueta: 'Eventos' }]}
      />

      <Seccion>
        <Contenedor className="flex flex-col gap-10">
          <EncabezadoSeccion titulo="Próximos eventos" />

          {proximos.datos.length === 0 ? (
            <EstadoVacio
              icono={<IconoCalendario className="size-8" />}
              titulo="No hay eventos programados"
              descripcion="En cuanto el programa publique la próxima actividad la verás aquí."
            />
          ) : (
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {proximos.datos.map((evento, indice) => (
                <li key={evento.id}>
                  <TarjetaEvento evento={evento} conPortada={indice < 3} />
                </li>
              ))}
            </ul>
          )}
        </Contenedor>
      </Seccion>

      {pasados.datos.length > 0 && (
        <Seccion fondo="sutil">
          <Contenedor className="flex flex-col gap-10">
            <EncabezadoSeccion
              titulo="Eventos anteriores"
              descripcion="Lo que ya pasó queda publicado: sirve para ver qué hace el programa durante el año."
            />
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {pasados.datos.map((evento) => (
                <li key={evento.id}>
                  <TarjetaEvento evento={evento} conPortada={false} />
                </li>
              ))}
            </ul>
          </Contenedor>
        </Seccion>
      )}
    </>
  );
}
