import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

/**
 * Tipografia principal del manual de marca Icesi.
 *
 * next/font descarga la fuente en tiempo de build y la sirve desde nuestro
 * propio dominio: no hay peticion a Google en tiempo de ejecucion.
 *
 * Pendiente antes de produccion: confirmar la licencia de uso comercial,
 * como advierte el manual (pagina 33).
 */
const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  display: 'swap',
  weight: ['200', '300', '400', '500', '600', '700', '800'],
  variable: '--fuente-plus-jakarta',
});

export const metadata: Metadata = {
  title: {
    default: 'Ingeniería de Sistemas | Universidad Icesi',
    template: '%s | Ingeniería de Sistemas Icesi',
  },
  description:
    'Programa de Ingeniería de Sistemas de la Universidad Icesi: información del programa, eventos, novedades e inscripción.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={plusJakarta.variable}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
