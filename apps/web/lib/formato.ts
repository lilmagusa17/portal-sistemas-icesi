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

/**
 * Desfase fijo de Colombia. El pais no usa horario de verano, asi que el
 * desfase es constante y se puede escribir a mano sin arriesgar una hora
 * corrida media parte del ano.
 */
export const DESFASE_COLOMBIA = '-05:00';

/**
 * Valor para un `<input type="datetime-local">` en hora de Cali.
 *
 * Se formatea con el local `sv-SE` a proposito: es el unico que entrega el
 * orden `AAAA-MM-DD HH:mm` que el control espera, sin armar la cadena a mano
 * con los componentes de la fecha.
 */
const formatoEntrada = new Intl.DateTimeFormat('sv-SE', {
  timeZone: ZONA,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

export function paraEntradaFechaHora(valor: string | Date | null | undefined): string {
  const fecha = aFecha(valor);
  return fecha ? formatoEntrada.format(fecha).replace(' ', 'T') : '';
}

/**
 * `AAAA-MM-DD HH:mm` en hora de Cali, para exportaciones.
 *
 * Excel no reconoce como fecha un instante ISO con `T` y `Z`: lo deja como
 * texto y no se puede ordenar ni filtrar por rango. Este formato si lo
 * reconoce, y la hora que muestra es la de aqui, no UTC.
 */
export function fechaHoraPlana(valor: string | Date | null | undefined): string {
  const fecha = aFecha(valor);
  return fecha ? formatoEntrada.format(fecha) : '';
}

/**
 * Convierte lo que escribe un `<input type="datetime-local">` en un instante.
 *
 * El control entrega una hora sin zona (`2027-02-18T15:00`). Si se pasara tal
 * cual, el servidor la interpretaria en su propia zona —en produccion, UTC— y
 * el evento se publicaria cinco horas corrido. Por eso se le pega el desfase
 * de Colombia antes de mandarla a la API.
 */
export function instanteDesdeEntrada(valor: string): string | null {
  if (!valor) return null;
  const conSegundos = valor.length === 16 ? `${valor}:00` : valor;
  const fecha = new Date(`${conSegundos}${DESFASE_COLOMBIA}`);
  return Number.isNaN(fecha.getTime()) ? null : fecha.toISOString();
}
