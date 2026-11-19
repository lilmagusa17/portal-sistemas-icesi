import type { EstadoContenido } from '@plataforma/types';
import { cambiarEstadoContenido } from '../../acciones/panel';
import { BotonEnvio } from './boton-envio';

/**
 * Publicar, despublicar o archivar desde el listado.
 *
 * Son formularios y no enlaces porque cambian el estado del servidor: un GET lo
 * podria disparar un prefetch del navegador sin que nadie haga clic.
 *
 * No hay boton de borrar: el contenido se archiva. La auditoria de la Fase 4
 * apunta a filas que tienen que seguir existiendo, y lo archivado desaparece
 * del sitio igual.
 */
export type SeccionContenido =
  | 'novedades'
  | 'eventos'
  | 'paginas'
  | 'galerias'
  | 'graduados'
  | 'trayectorias';

export function AccionesEstado({
  seccion,
  id,
  estado,
}: {
  seccion: SeccionContenido;
  id: string;
  estado: EstadoContenido;
}) {
  const destinos: { estado: EstadoContenido; etiqueta: string }[] =
    estado === 'PUBLICADO'
      ? [
          { estado: 'BORRADOR', etiqueta: 'Despublicar' },
          { estado: 'ARCHIVADO', etiqueta: 'Archivar' },
        ]
      : estado === 'BORRADOR'
        ? [
            { estado: 'PUBLICADO', etiqueta: 'Publicar' },
            { estado: 'ARCHIVADO', etiqueta: 'Archivar' },
          ]
        : [{ estado: 'BORRADOR', etiqueta: 'Recuperar' }];

  return (
    <div className="flex flex-wrap gap-2">
      {destinos.map((destino) => (
        <form key={destino.estado} action={cambiarEstadoContenido}>
          <input type="hidden" name="seccion" value={seccion} />
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="estado" value={destino.estado} />
          <BotonEnvio
            variante={destino.estado === 'PUBLICADO' ? 'primario' : 'secundario'}
            tamano="pequeno"
            etiqueta={destino.etiqueta}
          />
        </form>
      ))}
    </div>
  );
}
