'use client';

import { Casilla } from '@plataforma/ui';

/**
 * Autorizacion de tratamiento de datos personales (Ley 1581 de 2012).
 *
 * Aparece en los tres formularios que guardan datos de una persona: crear
 * cuenta, inscribirse y registrarse a un evento. Esta en un componente para
 * que el texto sea el mismo en los tres y se corrija en un solo lugar. El
 * servidor la vuelve a exigir: la casilla marcada en el navegador no prueba
 * nada.
 */
export function CasillaAutorizacion({ nombre = 'autorizaDatos' }: { nombre?: string }) {
  return (
    <Casilla
      name={nombre}
      value="si"
      required
      etiqueta={
        <>
          Autorizo a la Universidad Icesi a tratar mis datos personales para contactarme sobre el
          programa de Ingeniería de Sistemas, conforme a la{' '}
          <a
            href="https://www.icesi.edu.co/politica-de-privacidad"
            target="_blank"
            rel="noreferrer"
            className="text-azul font-semibold underline underline-offset-2"
          >
            política de tratamiento de datos
          </a>{' '}
          y a la Ley 1581 de 2012.
        </>
      }
    />
  );
}
