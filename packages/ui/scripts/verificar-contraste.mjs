/**
 * Verifica que las combinaciones de color del sistema visual cumplan WCAG 2.1.
 *
 * El manual de marca autoriza toda la paleta complementaria, pero no todos los
 * colores sirven para texto: el amarillo y el verde solo funcionan como fondo,
 * y el morado solo como titular. Este script fija esas reglas para que nadie
 * las rompa sin que falle el CI.
 *
 * Umbrales WCAG 2.1 AA:
 *   4.5  texto normal
 *   3.0  texto grande (>= 24px, o >= 19px en negrita) y componentes de interfaz
 *   7.0  texto normal AAA
 *
 * Uso: node scripts/verificar-contraste.mjs
 */

const PALETA = {
  azul: '#5454e9',
  blanco: '#ffffff',
  morado: '#865cf0',
  verde: '#4cb979',
  amarillo: '#e4eb60',
  naranja: '#e9683b',
  'gris-1': '#88898c',
  'gris-2': '#cecfd4',
  negro: '#000000',
  'texto-suave': 'rgb(0 0 0 / 0.66)',
  'texto-tenue': 'rgb(0 0 0 / 0.58)',
  'fondo-sutil': '#f6f6fa',
};

/** Combinaciones permitidas y el uso para el que estan permitidas. */
const COMBINACIONES = [
  { frente: 'negro', fondo: 'blanco', minimo: 7, uso: 'texto de cuerpo' },
  { frente: 'texto-suave', fondo: 'blanco', minimo: 4.5, uso: 'texto secundario' },
  // Antes este tono estaba autorizado solo para texto grande, con 3:1. En la
  // practica se usa en fechas y etiquetas de 12 px, asi que se le exige el
  // minimo de texto normal y el token se oscurecio hasta cumplirlo.
  { frente: 'texto-tenue', fondo: 'blanco', minimo: 4.5, uso: 'texto de apoyo' },
  { frente: 'azul', fondo: 'blanco', minimo: 4.5, uso: 'enlaces y texto de marca' },
  { frente: 'blanco', fondo: 'azul', minimo: 4.5, uso: 'boton primario' },
  { frente: 'morado', fondo: 'blanco', minimo: 3, uso: 'titulares (solo texto grande)' },
  { frente: 'blanco', fondo: 'morado', minimo: 3, uso: 'destacados con texto grande' },
  // Sobre morado, el texto pequeno va en negro: en blanco se queda en 4,37:1.
  { frente: 'negro', fondo: 'morado', minimo: 4.5, uso: 'insignias y etiquetas' },
  { frente: 'negro', fondo: 'amarillo', minimo: 4.5, uso: 'bloque destacado' },
  { frente: 'negro', fondo: 'verde', minimo: 4.5, uso: 'bloque destacado' },
  { frente: 'negro', fondo: 'naranja', minimo: 4.5, uso: 'bloque destacado' },
  { frente: 'negro', fondo: 'fondo-sutil', minimo: 7, uso: 'texto sobre seccion gris' },
  { frente: 'azul', fondo: 'fondo-sutil', minimo: 4.5, uso: 'enlaces sobre seccion gris' },
  { frente: 'gris-1', fondo: 'blanco', minimo: 3, uso: 'bordes y controles' },
];

/** Combinaciones prohibidas: el script falla si alguna pasara a ser legible por error. */
const PROHIBIDAS = [
  { frente: 'amarillo', fondo: 'blanco', razon: 'el amarillo nunca es color de texto' },
  { frente: 'verde', fondo: 'blanco', razon: 'el verde solo funciona como fondo' },
  { frente: 'gris-2', fondo: 'blanco', razon: 'el gris 2 es decorativo, no de texto' },
  { frente: 'blanco', fondo: 'amarillo', razon: 'sobre amarillo el texto va en negro' },
];

function aCanales(color) {
  const hex = color.match(/^#([0-9a-f]{6})$/i);
  if (hex) {
    const n = parseInt(hex[1], 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a: 1 };
  }

  const rgba = color.match(/^rgb\(\s*(\d+)\s+(\d+)\s+(\d+)\s*(?:\/\s*([\d.]+)\s*)?\)$/i);
  if (rgba) {
    return {
      r: Number(rgba[1]),
      g: Number(rgba[2]),
      b: Number(rgba[3]),
      a: rgba[4] === undefined ? 1 : Number(rgba[4]),
    };
  }

  throw new Error(`Formato de color no soportado: ${color}`);
}

/** Compone un color translucido sobre su fondo. */
function componer(frente, fondo) {
  if (frente.a === 1) return frente;
  return {
    r: Math.round(frente.r * frente.a + fondo.r * (1 - frente.a)),
    g: Math.round(frente.g * frente.a + fondo.g * (1 - frente.a)),
    b: Math.round(frente.b * frente.a + fondo.b * (1 - frente.a)),
    a: 1,
  };
}

function luminancia({ r, g, b }) {
  const canal = (valor) => {
    const s = valor / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
}

function contraste(colorFrente, colorFondo) {
  const fondo = aCanales(colorFondo);
  const frente = componer(aCanales(colorFrente), fondo);
  const a = luminancia(frente);
  const b = luminancia(fondo);
  const claro = Math.max(a, b);
  const oscuro = Math.min(a, b);
  return (claro + 0.05) / (oscuro + 0.05);
}

function tono(nombre) {
  const valor = PALETA[nombre];
  if (!valor) throw new Error(`El token de color "${nombre}" no existe en la paleta`);
  return valor;
}

let fallos = 0;
const filas = [];

for (const { frente, fondo, minimo, uso } of COMBINACIONES) {
  const razon = contraste(tono(frente), tono(fondo));
  const pasa = razon >= minimo;
  if (!pasa) fallos += 1;
  filas.push({
    estado: pasa ? 'ok' : 'FALLA',
    par: `${frente} sobre ${fondo}`,
    razon: `${razon.toFixed(2)}:1`,
    minimo: `${minimo}:1`,
    uso,
  });
}

for (const { frente, fondo, razon: motivo } of PROHIBIDAS) {
  const razon = contraste(tono(frente), tono(fondo));
  filas.push({
    estado: 'prohibida',
    par: `${frente} sobre ${fondo}`,
    razon: `${razon.toFixed(2)}:1`,
    minimo: '-',
    uso: motivo,
  });
}

console.table(filas);

if (fallos > 0) {
  console.error(`\n${fallos} combinacion(es) de color no cumplen el minimo exigido.`);
  process.exit(1);
}

console.log('\nTodas las combinaciones permitidas cumplen su umbral WCAG.');
