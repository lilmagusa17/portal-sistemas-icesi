import type { NextConfig } from 'next';
import { CABECERAS_FIJAS } from './lib/cabeceras';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  typedRoutes: true,
  // Los paquetes del workspace se publican como TypeScript sin compilar.
  transpilePackages: ['@plataforma/ui', '@plataforma/types'],
  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'res.cloudinary.com' }],
  },
  /*
    Carpeta de compilacion.

    Por omision es `.next`, la misma que usa `pnpm dev`. Compilar encima de un
    servidor de desarrollo corriendo lo deja servir archivos a medio escribir,
    asi que las pruebas de extremo a extremo compilan en otra carpeta con
    `NEXT_DIST_DIR`.
  */
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}),
  /*
    Las cabeceras que no cambian, en toda respuesta.

    Aqui y no solo en el middleware porque esto si alcanza a los archivos
    estaticos —una foto de `public`, un script de `_next/static`—, que el
    middleware se salta a proposito. La politica de contenido no puede estar
    aqui: lleva un nonce por peticion.
  */
  async headers() {
    return [{ source: '/:ruta*', headers: [...CABECERAS_FIJAS] }];
  },
};

export default nextConfig;
