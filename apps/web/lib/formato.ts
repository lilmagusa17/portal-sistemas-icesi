/**
 * Formato de fechas del sitio.
 *
 * Todo se formatea con zona fija `America/Bogota`: el servidor puede estar en
 * UTC y la fecha de un evento no debe cambiar de dia segun donde corra el
 * render. Las llamadas van desde Server Components, asi que no hay riesgo de
 * discrepancia entre servidor y navegador.
 */

const ZONA = 'America/Bogota';
const LOCAL = 'es-CO';

const formatoLargo = new Intl.DateTimeFormat(LOCAL, {
  timeZone: ZONA,
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const formatoCorto = new Intl.DateTimeFormat(LOCAL, {
  timeZone: ZONA,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const formatoHora = new Intl.DateTimeFormat(LOCAL, {
  timeZone: ZONA,
  hour: 'numeric',
  minute: '2-digit',
});

const formatoDia = new Intl.DateTimeFormat(LOCAL, { timeZone: ZONA, day: '2-digit' });
const formatoMes = new Intl.DateTimeFormat(LOCAL, { timeZone: ZONA, month: 'short' });

function aFecha(valor: string | Date | null | undefined): Date | null {
  if (!valor) return null;
  const fecha = valor instanceof Date ? valor : new Date(valor);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
}

/** `12 de marzo de 2026` */
export function fechaLarga(valor: string | Date | null | undefined): string {
  const fecha = aFecha(valor);
  return fecha ? formatoLargo.format(fecha) : '';
}

/** `12 mar 2026` */
export function fechaCorta(valor: string | Date | null | undefined): string {
  const fecha = aFecha(valor);
  return fecha ? formatoCorto.format(fecha) : '';
}

/** `6:00 p. m.` */
export function hora(valor: string | Date | null | undefined): string {
  const fecha = aFecha(valor);
  return fecha ? formatoHora.format(fecha) : '';
}

/** Dia y mes sueltos para el bloque tipo calendario de las tarjetas de evento. */
export function diaYMes(valor: string | Date | null | undefined): { dia: string; mes: string } {
  const fecha = aFecha(valor);
  if (!fecha) return { dia: '--', mes: '' };
  return {
    dia: formatoDia.format(fecha),
    // Intl agrega punto en los meses abreviados ("mar."); estorba en mayuscula.
    mes: formatoMes.format(fecha).replace('.', '').toUpperCase(),
  };
}

/**
 * Franja horaria del evento. Si termina el mismo dia muestra `inicio - fin`;
 * si cruza de dia, repite la fecha completa.
 */
export function franjaEvento(inicio: string | Date, fin?: string | Date | null): string {
  const desde = aFecha(inicio);
  if (!desde) return '';

  const hasta = aFecha(fin);
  if (!hasta) return `${fechaLarga(desde)}, ${hora(desde)}`;

  const mismoDia = formatoLargo.format(desde) === formatoLargo.format(hasta);
  return mismoDia
    ? `${fechaLarga(desde)}, ${hora(desde)} a ${hora(hasta)}`
    : `${fechaCorta(desde)} ${hora(desde)} — ${fechaCorta(hasta)} ${hora(hasta)}`;
}

export function esFutura(valor: string | Date | null | undefined): boolean {
  const fecha = aFecha(valor);
  return fecha ? fecha.getTime() > Date.now() : false;
}
