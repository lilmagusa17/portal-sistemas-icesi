import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

/**
 * Tipografia principal del manual de marca Icesi.
 *
 * next/font descarga la fuente en tiempo de build y la sirve desde nuestro
 * propio dominio: no hay peticion a Google en tiempo de ejecucion.
 *
 * Licencia: SIL Open Font License 1.1, que permite uso comercial y
 * autoalojamiento. El manual pedia verificarla (pagina 33); queda cerrado.
 */
const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  display: 'swap',
  weight: ['200', '300', '400', '500', '600', '700', '800'],
  variable: '--fuente-plus-jakarta',
});

const SITIO = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

export const metadata: Metadata = {
  // Base para que las URL de Open Graph y del mapa del sitio salgan absolutas.
  metadataBase: new URL(SITIO),
  title: {
    default: 'Ingeniería de Sistemas | Universidad Icesi',
    template: '%s | Ingeniería de Sistemas Icesi',
  },
  description:
    'Programa de Ingeniería de Sistemas de la Universidad Icesi: información del programa, eventos, novedades e inscripción.',
  openGraph: {
    type: 'website',
    locale: 'es_CO',
    siteName: 'Ingeniería de Sistemas | Universidad Icesi',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={plusJakarta.variable}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
