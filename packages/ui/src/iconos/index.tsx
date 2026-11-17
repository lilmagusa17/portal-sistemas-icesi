import type { SVGProps } from 'react';
import { cn } from '../lib/cn';

/**
 * Iconografia funcional Icesi.
 *
 * Reglas de construccion del manual de marca:
 * - esquinas angulares (strokeLinejoin "miter")
 * - terminaciones rectas (strokeLinecap "butt")
 * - grosor de linea uniforme (1.75 en una retcula de 24)
 * - trazo, nunca plasta de color
 * - el color sale de currentColor, asi que solo toma colores de la paleta
 */
export type PropiedadesIcono = SVGProps<SVGSVGElement> & {
  /** Texto para lectores de pantalla. Sin el, el icono es decorativo. */
  titulo?: string;
};

function Base({ titulo, className, children, ...resto }: PropiedadesIcono) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="butt"
      strokeLinejoin="miter"
      role={titulo ? 'img' : undefined}
      aria-hidden={titulo ? undefined : true}
      focusable="false"
      className={cn('inline-block shrink-0', className)}
      {...resto}
    >
      {titulo && <title>{titulo}</title>}
      {children}
    </svg>
  );
}

export function IconoFlechaDerecha(props: PropiedadesIcono) {
  return (
    <Base {...props}>
      <path d="M4 12h15M13 6l6 6-6 6" />
    </Base>
  );
}

export function IconoFlechaAbajo(props: PropiedadesIcono) {
  return (
    <Base {...props}>
      <path d="M12 4v15M6 13l6 6 6-6" />
    </Base>
  );
}

export function IconoCalendario(props: PropiedadesIcono) {
  return (
    <Base {...props}>
      <path d="M3 6h18v15H3zM3 10h18M8 3v4M16 3v4" />
    </Base>
  );
}

export function IconoReloj(props: PropiedadesIcono) {
  return (
    <Base {...props}>
      <path d="M12 3 21 12l-9 9-9-9z" />
      <path d="M12 7v5h4" />
    </Base>
  );
}

export function IconoUbicacion(props: PropiedadesIcono) {
  return (
    <Base {...props}>
      <path d="M12 21 5 13V4h14v9z" />
      <path d="M9 9h6v4H9z" />
    </Base>
  );
}

export function IconoUsuario(props: PropiedadesIcono) {
  return (
    <Base {...props}>
      <path d="M8 3h8v7H8zM4 21v-4l4-3h8l4 3v4z" />
    </Base>
  );
}

export function IconoCorreo(props: PropiedadesIcono) {
  return (
    <Base {...props}>
      <path d="M3 5h18v14H3zM3 5l9 8 9-8" />
    </Base>
  );
}

export function IconoTelefono(props: PropiedadesIcono) {
  return (
    <Base {...props}>
      <path d="M6 3h5l1 5-3 2 5 5 2-3 5 1v5h-4L6 11z" />
    </Base>
  );
}

export function IconoDescargar(props: PropiedadesIcono) {
  return (
    <Base {...props}>
      <path d="M12 3v11M7 10l5 5 5-5M4 20h16" />
    </Base>
  );
}

export function IconoEnlaceExterno(props: PropiedadesIcono) {
  return (
    <Base {...props}>
      <path d="M14 4h6v6M20 4 11 13M18 14v6H4V6h6" />
    </Base>
  );
}

export function IconoMenu(props: PropiedadesIcono) {
  return (
    <Base {...props}>
      <path d="M3 6h18M3 12h18M3 18h18" />
    </Base>
  );
}

export function IconoCerrar(props: PropiedadesIcono) {
  return (
    <Base {...props}>
      <path d="M5 5l14 14M19 5 5 19" />
    </Base>
  );
}

export function IconoBuscar(props: PropiedadesIcono) {
  return (
    <Base {...props}>
      <path d="M4 4h12v12H4zM16 16l4 4" />
    </Base>
  );
}

export function IconoReproducir(props: PropiedadesIcono) {
  return (
    <Base {...props}>
      <path d="M3 4h18v14H3zM10 8l5 3-5 3z" />
    </Base>
  );
}

export function IconoImagen(props: PropiedadesIcono) {
  return (
    <Base {...props}>
      <path d="M3 5h18v14H3zM3 15l5-5 4 4 3-3 6 6" />
    </Base>
  );
}

export function IconoDocumento(props: PropiedadesIcono) {
  return (
    <Base {...props}>
      <path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6" />
    </Base>
  );
}

export function IconoVerificado(props: PropiedadesIcono) {
  return (
    <Base {...props}>
      <path d="M12 3l2.5 2H18v3.5L20.5 11 18 13.5V17h-3.5L12 19.5 9.5 17H6v-3.5L3.5 11 6 8.5V5h3.5z" />
      <path d="M8.5 11.5 11 14l5-5" />
    </Base>
  );
}

export function IconoAtencion(props: PropiedadesIcono) {
  return (
    <Base {...props}>
      <path d="M12 3 22 20H2zM12 10v4M12 16.5v.5" />
    </Base>
  );
}
