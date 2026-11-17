import type { Metadata } from 'next';
import { Contenedor, IconoUsuario, Seccion } from '@plataforma/ui';
import { CabeceraPagina } from '../../../componentes/cabecera-pagina';
import { CintaCta } from '../../../componentes/cinta-cta';
import { EstadoVacio } from '../../../componentes/estado-vacio';
import { TarjetaGraduado } from '../../../componentes/tarjeta-graduado';
import { graduados } from '../../../lib/contenido';

export const metadata: Metadata = {
  title: 'Graduados',
  description:
    'Perfiles de egresados del programa de Ingeniería de Sistemas de la Universidad Icesi y dónde trabajan hoy.',
};

/**
 * Perfiles de egresados.
 *
 * La API ya devuelve primero los destacados y luego el orden manual, asi que
 * aqui no se reordena nada: el programa decide el orden desde el panel.
 */
export default async function PaginaGraduados() {
  const egresados = await graduados(48);

  return (
    <>
      <CabeceraPagina
        antetitulo="Egresados"
        titulo="Dónde están nuestros graduados"
        descripcion="Quienes se graduaron del programa trabajan en desarrollo de software, datos, consultoría y proyectos propios, en Colombia y fuera del país."
        migas={[{ href: '/graduados', etiqueta: 'Graduados' }]}
      />

      <Seccion>
        <Contenedor>
          {egresados.datos.length === 0 ? (
            <EstadoVacio
              icono={<IconoUsuario className="size-8" />}
              titulo="Aún no hay perfiles publicados"
              descripcion="Los perfiles de egresados se cargan desde el panel de administración."
            />
          ) : (
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {egresados.datos.map((egresado) => (
                <li key={egresado.id}>
                  <TarjetaGraduado graduado={egresado} />
                </li>
              ))}
            </ul>
          )}
        </Contenedor>
      </Seccion>

      <CintaCta
        titulo="¿Eres egresado del programa?"
        descripcion="Escríbenos si quieres que tu perfil aparezca en esta página o participar en actividades con estudiantes."
        accion={{ href: '/contacto', etiqueta: 'Escríbenos' }}
      />
    </>
  );
}
