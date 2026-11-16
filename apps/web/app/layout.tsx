import type { Metadata } from 'next';
import './globals.css';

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
    <html lang="es">
      <body className="antialiased">{children}</body>
    </html>
  );
}
