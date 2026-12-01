/**
 * Prepara para la web las fotos que entrega el programa.
 *
 * Lo que llega a `apps/web/public/Assets/` son los originales tal como salen de
 * la camara o del telefono: cinco megas por foto, nombres con tildes y
 * espacios, y a veces HEIC, que ningun navegador fuera de Safari sabe mostrar.
 * Eso no se sirve: este script los normaliza y escribe el resultado en
 * `apps/web/public/medios/`, que es lo que se publica.
 *
 * Que hace con cada archivo:
 *
 * - Aplica la rotacion del EXIF y luego borra los metadatos. Una foto de
 *   telefono lleva dentro la ubicacion donde se tomo; publicarla tal cual es
 *   publicar eso tambien.
 * - Reduce a 1600 px de lado mayor, que es lo que necesita el visor a pantalla
 *   completa en una pantalla de retina, y guarda JPEG progresivo.
 * - Recorta los retratos a cuadrado, que es la proporcion con la que la
 *   tarjeta de graduado los pinta.
 * - Apunta el nombre, el texto alternativo, los creditos y las medidas reales
 *   en `apps/api/prisma/medios-reales.json`, que es de donde los lee el seed.
 *
 * Es idempotente y no toca los originales. Si se agregan fotos, se agregan a
 * `CATALOGO` y se vuelve a correr:
 *
 *     pnpm medios:preparar
 *
 * Sobre HEIC: libvips (el motor de sharp) trae el contenedor pero no el
 * decodificador de HEVC, asi que un HEIC de iPhone no se puede abrir aqui. El
 * script lo dice y sigue con los demas. La salida es pedirle al programa el
 * JPG, o exportarlo desde Fotos de Windows con las extensiones HEVC
 * instaladas.
 */
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ORIGENES = path.join(RAIZ, 'apps/web/public/Assets');
const DESTINO = path.join(RAIZ, 'apps/web/public/medios');
const MANIFIESTO = path.join(RAIZ, 'apps/api/prisma/medios-reales.json');

/** Lado mayor de una foto de galeria. Por encima de esto nadie nota la mejora. */
const LADO_MAYOR = 1600;
/** Lado del recorte cuadrado de los retratos. */
const LADO_RETRATO = 1000;
const CALIDAD = 78;

/**
 * El catalogo es la unica fuente de verdad.
 *
 * `alt` describe lo que se ve, no lo que el archivo se llama: es lo que escucha
 * quien usa un lector de pantalla y lo que se lee si la imagen no carga. `tags`
 * agrupa, y el seed arma las galerias a partir de ahi.
 */
const CATALOGO = [
  // ---------------------------------------------------------------- misiones
  {
    origen: 'Fotos Misión Argentina 2024/Visita AWS.JPG',
    grupo: 'misiones',
    nombre: 'argentina-2024-aws',
    forma: 'paisaje',
    alt: 'Grupo grande de estudiantes del programa posando bajo el logo de AWS en las oficinas de la empresa en Buenos Aires',
    tags: ['mision', 'argentina-2024'],
  },
  {
    origen: 'Fotos Misión Argentina 2024/Visita Datacenter IPLAN.JPG',
    grupo: 'misiones',
    nombre: 'argentina-2024-datacenter-iplan',
    forma: 'paisaje',
    alt: 'Doce estudiantes frente al letrero del centro de datos Ringo DCI de IPLAN, en Buenos Aires',
    tags: ['mision', 'argentina-2024'],
  },
  {
    origen: 'Fotos Misión Argentina 2024/Visita Datalytics.JPG',
    grupo: 'misiones',
    nombre: 'argentina-2024-datalytics',
    forma: 'paisaje',
    alt: 'Estudiantes reunidos en la terraza de las oficinas de Datalytics, con los edificios de Buenos Aires detrás',
    tags: ['mision', 'argentina-2024'],
  },
  {
    origen: 'Fotos Misión Argentina 2024/Visita ITBA.JPG',
    grupo: 'misiones',
    nombre: 'argentina-2024-itba',
    forma: 'paisaje',
    alt: 'Estudiantes sentados y de pie a la entrada del Instituto Tecnológico de Buenos Aires, junto al pendón del ITBA',
    tags: ['mision', 'argentina-2024'],
  },

  // Misión Madrid 2025: los originales son HEIC y no se pueden abrir aquí.
  // Entran en cuanto el programa entregue el JPG; el catálogo ya los espera.
  {
    origen: 'Fotos Misión Madrid 2025/Madrid.HEIC',
    grupo: 'misiones',
    nombre: 'madrid-2025-ciudad',
    forma: 'paisaje',
    alt: 'Estudiantes del programa durante la misión académica a Madrid en 2025',
    tags: ['mision', 'madrid-2025'],
    opcional: true,
  },
  {
    origen: 'Fotos Misión Madrid 2025/Visita BBVA.HEIC',
    grupo: 'misiones',
    nombre: 'madrid-2025-bbva',
    forma: 'paisaje',
    alt: 'Visita de los estudiantes a las oficinas del BBVA en Madrid',
    tags: ['mision', 'madrid-2025'],
    opcional: true,
  },
  {
    origen: 'Fotos Misión Madrid 2025/Visita UPM.HEIC',
    grupo: 'misiones',
    nombre: 'madrid-2025-upm',
    forma: 'paisaje',
    alt: 'Visita de los estudiantes a la Universidad Politécnica de Madrid',
    tags: ['mision', 'madrid-2025'],
    opcional: true,
  },
  {
    origen: 'Fotos Misión Madrid 2025/Visita UPM 2.HEIC',
    grupo: 'misiones',
    nombre: 'madrid-2025-upm-2',
    forma: 'paisaje',
    alt: 'Segundo momento de la visita de los estudiantes a la Universidad Politécnica de Madrid',
    tags: ['mision', 'madrid-2025'],
    opcional: true,
  },

  // --------------------------------------------------------------- maratones
  {
    origen: 'Maratones programación/WhatsApp Image 2026-10-03 at 9.00.56 AM (1).jpeg',
    grupo: 'maratones',
    nombre: 'maraton-2026-equipo-verde',
    forma: 'paisaje',
    alt: 'Tres estudiantes con camiseta verde y escarapela del concurso, frente al pendón de la Maratón Nacional de Programación ACIS-REDIS',
    tags: ['maraton'],
  },
  {
    origen: 'Maratones programación/WhatsApp Image 2026-10-03 at 9.00.56 AM.jpeg',
    grupo: 'maratones',
    nombre: 'maraton-2026-equipo-naranja',
    forma: 'paisaje',
    alt: 'Tres estudiantes con camiseta naranja de la Maratón 2026 posando ante el pendón del concurso',
    tags: ['maraton'],
  },
  {
    origen: 'Maratones programación/WhatsApp Image 2026-10-03 at 9.00.57 AM.jpeg',
    grupo: 'maratones',
    nombre: 'maraton-2026-equipo-morado',
    forma: 'paisaje',
    alt: 'Tres estudiantes con camiseta morada de la Maratón 2026 junto al pendón de la International Collegiate Programming Contest',
    tags: ['maraton'],
  },

  // ------------------------------------------------------------ premiaciones
  {
    origen: 'premiaciones/Premio Semillas del futuro HUAWEI.png',
    grupo: 'premiaciones',
    nombre: 'huawei-ict-competition',
    forma: 'paisaje',
    alt: 'Tres estudiantes sostienen sus trofeos frente al pendón de la final regional de la Huawei ICT Competition para Latinoamérica',
    tags: ['premio'],
  },

  // ---------------------------------------------------------------- graduados
  {
    origen: 'graduados/Foto Grace Lewis.png',
    grupo: 'graduados',
    nombre: 'grace-lewis',
    forma: 'retrato',
    alt: 'Retrato de Grace Lewis, graduada del programa',
    tags: ['graduado'],
  },
  {
    origen: 'graduados/Foto graduada Ana María Arango.jpeg',
    grupo: 'graduados',
    nombre: 'ana-maria-arango',
    forma: 'retrato',
    alt: 'Retrato de Ana María Arango, graduada del programa',
    tags: ['graduado'],
  },
  {
    origen: 'graduados/Foto graduada Diana Torres.png',
    grupo: 'graduados',
    nombre: 'diana-torres',
    forma: 'retrato',
    alt: 'Retrato de Diana Torres, graduada del programa',
    tags: ['graduado'],
  },
  {
    origen: 'graduados/Foto graduado Luis Miguel Paz.jpeg',
    grupo: 'graduados',
    nombre: 'luis-miguel-paz',
    forma: 'retrato',
    posicion: 'top',
    alt: 'Retrato de Luis Miguel Paz, graduado del programa',
    tags: ['graduado'],
  },
  {
    origen: 'graduados/Foto graduado Miguel Gonzalez.jpeg',
    grupo: 'graduados',
    nombre: 'miguel-gonzalez',
    forma: 'retrato',
    posicion: 'top',
    alt: 'Retrato de Miguel González, graduado del programa',
    tags: ['graduado'],
  },
  {
    origen: 'graduados/Foto graduado Nelson Quiñones.jpeg',
    grupo: 'graduados',
    nombre: 'nelson-quinones',
    forma: 'retrato',
    posicion: 'top',
    alt: 'Retrato de Nelson Quiñones, graduado del programa',
    tags: ['graduado'],
  },
  {
    origen: 'graduados/Foto Sebastián Santamaria.png',
    grupo: 'graduados',
    nombre: 'sebastian-santamaria',
    forma: 'retrato',
    posicion: 'center',
    alt: 'Retrato de Sebastián Santamaría, graduado del programa',
    tags: ['graduado'],
  },
];

/** Un original que no se pudo abrir no detiene a los demas. */
async function procesar(entrada) {
  const origen = path.join(ORIGENES, entrada.origen);
  const relativa = `${entrada.grupo}/${entrada.nombre}.jpg`;
  const destino = path.join(DESTINO, relativa);

  const bytesOriginales = await readFile(origen).catch(() => null);
  if (!bytesOriginales) {
    return { estado: 'falta', entrada, motivo: 'el original no está en Assets' };
  }

  // `rotate()` sin argumentos aplica la orientacion del EXIF; sin esto, una
  // foto tomada en vertical sale acostada. Los metadatos no se copian.
  const imagen = sharp(bytesOriginales).rotate();

  const redimensionada =
    entrada.forma === 'retrato'
      ? imagen.resize({
          width: LADO_RETRATO,
          height: LADO_RETRATO,
          fit: 'cover',
          position: entrada.posicion ?? sharp.strategy.attention,
          withoutEnlargement: true,
        })
      : imagen.resize({
          width: LADO_MAYOR,
          height: LADO_MAYOR,
          fit: 'inside',
          withoutEnlargement: true,
        });

  let salida;
  try {
    salida = await redimensionada
      .jpeg({ quality: CALIDAD, progressive: true, mozjpeg: true })
      .toBuffer({ resolveWithObject: true });
  } catch (error) {
    return { estado: 'ilegible', entrada, motivo: primeraLinea(error) };
  }

  const anterior = await readFile(destino).catch(() => null);
  const igual = anterior !== null && huella(anterior) === huella(salida.data);
  if (!igual) {
    await mkdir(path.dirname(destino), { recursive: true });
    await writeFile(destino, salida.data);
  }

  return {
    estado: igual ? 'sin-cambios' : 'escrito',
    entrada,
    medio: {
      // `publicId` es la llave estable del seed y, mas adelante, la de
      // Cloudinary. Se deriva de la ruta, asi que renombrar es mover la fila.
      publicId: `programa/${entrada.grupo}/${entrada.nombre}`,
      url: `/medios/${relativa}`,
      tipo: 'IMAGEN',
      alt: entrada.alt,
      credito: entrada.credito ?? null,
      ancho: salida.info.width,
      alto: salida.info.height,
      bytes: salida.info.size,
      tags: entrada.tags,
    },
  };
}

function huella(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function primeraLinea(error) {
  return String(error instanceof Error ? error.message : error).split('\n')[0];
}

async function principal() {
  const resultados = [];
  for (const entrada of CATALOGO) {
    resultados.push(await procesar(entrada));
  }

  const listos = resultados.filter((resultado) => resultado.medio);
  const problemas = resultados.filter((resultado) => !resultado.medio);

  await writeFile(
    MANIFIESTO,
    `${JSON.stringify(
      listos.map((resultado) => resultado.medio),
      null,
      2,
    )}\n`,
  );

  const escritos = listos.filter((resultado) => resultado.estado === 'escrito').length;
  console.log(
    `Medios listos: ${listos.length} (${escritos} escritos, ${listos.length - escritos} sin cambios)`,
  );
  console.log(`Manifiesto: ${path.relative(RAIZ, MANIFIESTO)}`);

  for (const problema of problemas) {
    console.warn(`  ! ${problema.entrada.origen}: ${problema.motivo}`);
  }

  // Un original obligatorio que no se pudo procesar es un error: el seed
  // contaria con una foto que no existe. Los marcados `opcional` solo avisan.
  const bloqueantes = problemas.filter((problema) => !problema.entrada.opcional);
  if (bloqueantes.length > 0) {
    console.error(`\n${bloqueantes.length} archivo(s) obligatorio(s) no se pudieron preparar.`);
    process.exitCode = 1;
  }
}

await principal();
