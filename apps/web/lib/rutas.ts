/**
 * Mapa de navegacion del sitio publico.
 *
 * Esta en un solo lugar porque la cabecera, el menu movil y el pie muestran la
 * misma estructura. `as const` conserva los literales para que `typedRoutes`
 * de Next verifique en tiempo de compilacion que cada ruta existe.
 */

export const NAVEGACION = [
  { href: '/programa', etiqueta: 'Programa' },
  { href: '/novedades', etiqueta: 'Novedades' },
  { href: '/eventos', etiqueta: 'Eventos' },
  { href: '/galeria', etiqueta: 'Galería' },
  { href: '/graduados', etiqueta: 'Graduados' },
] as const;

/** Enlaces institucionales. Son externos: abren la pagina de la Universidad. */
export const ENLACES_UNIVERSIDAD = [
  { href: 'https://www.icesi.edu.co', etiqueta: 'Universidad Icesi' },
  {
    href: 'https://www.icesi.edu.co/programas/ingenieria-diseno-y-ciencias-aplicadas/ingenieria-de-sistemas/',
    etiqueta: 'Ficha oficial del programa',
  },
  {
    href: 'https://www.icesi.edu.co/politica-de-privacidad',
    etiqueta: 'Política de tratamiento de datos',
  },
] as const;

export const NOMBRE_PROGRAMA = 'Ingeniería de Sistemas';
export const NOMBRE_UNIVERSIDAD = 'Universidad Icesi';
