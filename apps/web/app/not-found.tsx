import Link from 'next/link';
import { Contenedor, variantesBoton } from '@plataforma/ui';
import { Cabecera } from '../componentes/cabecera';
import { Pie } from '../componentes/pie';
import { NAVEGACION } from '../lib/rutas';
import { ajustes } from '../lib/contenido';

/**
 * 404 del sitio.
 *
 * Vive en la raiz para que cubra tanto las direcciones que no existen como los
 * `notFound()` de las paginas de detalle. Trae su propia cabecera y pie: al
 * estar fuera del grupo `(sitio)` no hereda ese marco.
 */
export default async function NoEncontrado() {
  const configuracion = await ajustes();

  return (
    <div className="flex min-h-screen flex-col">
      <Cabecera />
      <main className="flex-1">
        <Contenedor className="flex max-w-2xl flex-col items-start gap-6 py-20 sm:py-28">
          <p className="text-despliegue text-azul font-extrabold">404</p>
          <h1 className="text-titulo-1 font-extrabold">Esta página no existe</h1>
          <p className="text-guia text-texto-suave">
            Puede que el contenido se haya archivado o que la dirección esté mal escrita. Estas son
            las secciones del sitio:
          </p>
          <ul className="flex flex-wrap gap-2">
            {NAVEGACION.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={variantesBoton({ variante: 'secundario', tamano: 'pequeno' })}
                >
                  {item.etiqueta}
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/" className={variantesBoton({ tamano: 'grande' })}>
            Ir al inicio
          </Link>
        </Contenedor>
      </main>
      <Pie ajustes={configuracion} />
    </div>
  );
}
