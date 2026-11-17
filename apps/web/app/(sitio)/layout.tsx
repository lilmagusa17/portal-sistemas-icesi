import { Cabecera } from '../../componentes/cabecera';
import { Pie } from '../../componentes/pie';
import { ajustes } from '../../lib/contenido';

/**
 * Marco del sitio publico: cabecera, contenido y pie.
 *
 * Los ajustes se piden una vez aqui y bajan al pie por propiedades, en vez de
 * que cada pagina los vuelva a pedir. El panel de administracion vivira en su
 * propio grupo de rutas con otro marco.
 */
export default async function LayoutSitio({ children }: { children: React.ReactNode }) {
  const configuracion = await ajustes();

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#contenido"
        className="bg-azul text-blanco sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-60 focus:rounded-sutil focus:px-4 focus:py-2 focus:font-semibold"
      >
        Saltar al contenido
      </a>
      <Cabecera />
      <main id="contenido" className="flex-1">
        {children}
      </main>
      <Pie ajustes={configuracion} />
    </div>
  );
}
