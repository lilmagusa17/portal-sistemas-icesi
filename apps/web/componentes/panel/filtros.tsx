import { Boton, Campo } from '@plataforma/ui';

/**
 * Filtros de un listado del panel.
 *
 * Es un formulario `GET`: cada combinacion de filtros queda en la direccion, se
 * puede compartir o guardar, y funciona sin JavaScript. Por eso tampoco hay
 * busqueda "mientras escribes": obligaria a mantener estado en el cliente para
 * ganar medio segundo en una tabla que se revisa de vez en cuando.
 *
 * Las opciones llegan como pares valor/etiqueta pero el `select` envia el
 * valor: los estados de la API son constantes (`PUBLICADO`) y lo que se lee en
 * pantalla es su nombre en espanol.
 */
export function Filtros({
  buscar,
  estado,
  opciones = [],
  etiquetaEstado = 'Estado',
  marcador = 'Todos',
  placeholder = 'Buscar por título',
}: {
  buscar?: string;
  estado?: string;
  opciones?: { valor: string; etiqueta: string }[];
  etiquetaEstado?: string;
  marcador?: string;
  placeholder?: string;
}) {
  return (
    <form method="get" className="flex flex-wrap items-end gap-3">
      <div className="min-w-56 flex-1">
        <Campo
          etiqueta="Buscar"
          name="buscar"
          type="search"
          defaultValue={buscar ?? ''}
          placeholder={placeholder}
        />
      </div>

      {opciones.length > 0 && (
        <div className="min-w-48">
          <label
            htmlFor="filtro-estado"
            className="text-menor text-texto mb-1.5 block font-semibold"
          >
            {etiquetaEstado}
          </label>
          <select
            id="filtro-estado"
            name="estado"
            defaultValue={estado ?? ''}
            className="border-borde-fuerte bg-blanco rounded-sutil text-texto focus:border-azul focus-visible:outline-azul w-full border px-3 py-2.5 text-base transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-1"
          >
            <option value="">{marcador}</option>
            {opciones.map((opcion) => (
              <option key={opcion.valor} value={opcion.valor}>
                {opcion.etiqueta}
              </option>
            ))}
          </select>
        </div>
      )}

      <Boton type="submit" variante="secundario">
        Filtrar
      </Boton>
    </form>
  );
}
