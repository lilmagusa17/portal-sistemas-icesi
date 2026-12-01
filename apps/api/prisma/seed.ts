/**
 * Datos de arranque para desarrollo. El contenido real lo carga el programa
 * desde el panel administrativo (Fase 11 del plan).
 *
 * Es idempotente: se puede correr varias veces sin duplicar. Los medios se
 * identifican por `publicId`, los contenidos por `slug` y la configuracion por
 * `clave`, asi que cada corrida actualiza en vez de insertar de nuevo.
 *
 * Las imagenes son de dos clases y conviene no confundirlas:
 *
 * - **Fotos reales del programa**, las que entrego la direccion. Salen de
 *   `medios-reales.json`, que escribe `pnpm medios:preparar` a partir de los
 *   originales. Los textos y las medidas de ahi son ciertos.
 * - **Placeholders**, los SVG de `apps/web/public/placeholders`. Quedan solo
 *   donde todavia no hay foto real: portadas de novedades y de eventos.
 *
 * Lo que acompana a las fotos reales —el cargo de cada graduado, su empresa—
 * sigue siendo provisional y se marca como tal: una foto real no vuelve cierto
 * el texto que tiene al lado.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { hash } from '@node-rs/argon2';
import {
  EstadoContenido,
  EstadoUsuario,
  Modalidad,
  PrismaClient,
  Rol,
  TipoMedio,
  type Prisma,
} from '@prisma/client';

const prisma = new PrismaClient();

/** Milisegundos en un dia, para fechas de eventos relativas a hoy. */
const DIA = 24 * 60 * 60 * 1000;

function enDias(dias: number, hora = 9, minuto = 0): Date {
  const fecha = new Date(Date.now() + dias * DIA);
  fecha.setHours(hora, minuto, 0, 0);
  return fecha;
}

/**
 * Administrador inicial. Las credenciales salen del entorno
 * (SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD, definidas en .env.example).
 * La contrasena se cambia desde el panel en el primer ingreso.
 */
async function crearAdministrador(): Promise<string | null> {
  const email = (process.env.SEED_ADMIN_EMAIL ?? 'admin@icesi.edu.co').toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;

  const existente = await prisma.usuario.findUnique({ where: { email } });
  if (existente) {
    console.log(`Administrador ya existe: ${email}`);
    return existente.id;
  }

  if (!password || password.length < 12) {
    console.warn('SEED_ADMIN_PASSWORD ausente o muy corta: no se crea el administrador.');
    return null;
  }

  const creado = await prisma.usuario.create({
    data: {
      email,
      passwordHash: await hash(password),
      nombre: 'Administración',
      apellido: 'Ingeniería de Sistemas',
      rol: Rol.ADMIN,
      estado: EstadoUsuario.ACTIVO,
      emailVerificadoEn: new Date(),
    },
  });

  console.log(`Administrador creado: ${email}`);
  return creado.id;
}

const CONFIGURACION: {
  clave: string;
  descripcion: string;
  valor: Prisma.InputJsonValue;
  /** El seed la crea vacia pero no la vuelve a escribir: ver `notificaciones`. */
  soloCrear?: boolean;
}[] = [
  {
    clave: 'contacto',
    descripcion: 'Datos de contacto que se muestran en el pie y en la página de contacto',
    valor: {
      direccion: 'Calle 18 No. 122-135, Pance, Cali, Colombia',
      telefono: '+57 (602) 555 2334',
      email: 'ingenieriadesistemas@icesi.edu.co',
    },
  },
  {
    clave: 'redes',
    descripcion: 'Perfiles del programa en redes sociales',
    valor: {
      instagram: '',
      linkedin: '',
      youtube: '',
    },
  },
  {
    clave: 'programa',
    descripcion: 'Datos del programa que se repiten en varias páginas',
    valor: {
      nombre: 'Pregrado en Ingeniería de Sistemas',
      profundizacion: 'Inteligencia Artificial',
      snies: '54021',
      duracionSemestres: 9,
      creditos: 144,
      titulo: 'Ingeniero(a) de Sistemas',
      acreditacion: 'Acreditación Internacional ABET',
      facultad: 'Facultad Barberi de Ingeniería, Diseño y Ciencias Aplicadas',
    },
  },
  {
    clave: 'inscripciones',
    descripcion: 'Convocatoria vigente del cuestionario de inscripción y si está abierta',
    valor: {
      convocatoria: '2027-1',
      abierta: true,
      mensajeCierre:
        'Las inscripciones para esta convocatoria están cerradas. Escríbenos y te avisamos cuando abra la siguiente.',
    },
  },
  {
    clave: 'notificaciones',
    descripcion: 'Correos del programa que reciben los avisos del sitio',
    // Vacía a propósito: las direcciones del director y de la asistente las
    // escribe el programa en Ajustes, no las inventa el seed. Y por eso mismo
    // el seed no la vuelve a escribir: correrlo otra vez no puede borrar los
    // correos a los que se está avisando.
    valor: { registrosEventos: [] },
    soloCrear: true,
  },
];

/**
 * Fotos reales, tal como las dejo `pnpm medios:preparar`.
 *
 * Se leen del archivo en vez de importarlo para no activar
 * `resolveJsonModule` en el tsconfig de la API por un solo uso del seed.
 */
type MedioReal = {
  publicId: string;
  url: string;
  tipo: 'IMAGEN' | 'VIDEO';
  alt: string;
  credito: string | null;
  ancho: number;
  alto: number;
  bytes: number;
  tags: string[];
};

const MEDIOS_REALES = JSON.parse(
  readFileSync(path.join(__dirname, 'medios-reales.json'), 'utf8'),
) as MedioReal[];

/**
 * Placeholders que quedan.
 *
 * Solo donde no hay foto real: las portadas de novedades y de eventos. Galeria
 * y graduados ya se sirven de `MEDIOS_REALES`.
 */
const PLACEHOLDERS = [
  ...[1, 2, 3].map((n) => ({
    publicId: `placeholder/novedad-${n}`,
    url: `/placeholders/novedad-${n}.svg`,
    tipo: TipoMedio.IMAGEN,
    alt: 'Imagen provisional con una composición geométrica en los colores de la Universidad Icesi',
    credito: null,
    ancho: 1200,
    alto: 675,
    bytes: null,
    tags: ['placeholder', 'novedad'],
  })),
  ...[1, 2, 3].map((n) => ({
    publicId: `placeholder/evento-${n}`,
    url: `/placeholders/evento-${n}.svg`,
    tipo: TipoMedio.IMAGEN,
    alt: 'Imagen provisional de evento con una composición geométrica en los colores de la Universidad',
    credito: null,
    ancho: 1200,
    alto: 675,
    bytes: null,
    tags: ['placeholder', 'evento'],
  })),
];

/** `publicId` hace de llave estable y `alt` nunca va vacio, ni en un placeholder. */
const MEDIOS = [
  ...PLACEHOLDERS,
  ...MEDIOS_REALES.map((medio) => ({
    ...medio,
    tipo: medio.tipo === 'VIDEO' ? TipoMedio.VIDEO : TipoMedio.IMAGEN,
  })),
];

/**
 * Lo que dejo de usarse al entrar las fotos reales.
 *
 * Sin esto, una base de desarrollo sembrada antes se queda con las galerias
 * inventadas y los retratos genericos al lado de los de verdad. Borrar el
 * medio arrastra su item de galeria (cascada) y deja en nulo la foto del
 * graduado que lo usara.
 */
const PREFIJOS_DE_MEDIO_RETIRADOS = ['placeholder/galeria-', 'placeholder/graduado-'];
const GALERIAS_RETIRADAS = [
  'laboratorios-y-espacios',
  'proyectos-de-estudiantes',
  'vida-del-programa',
];

const AVISO_PROVISIONAL =
  'Texto provisional. Este contenido se edita desde el panel de administración.';

const NOVEDADES = [
  {
    slug: 'el-programa-estrena-plataforma-de-informacion',
    titulo: 'El programa estrena plataforma de información',
    resumen:
      'Ingeniería de Sistemas tiene ahora su propio sitio, con agenda de eventos, novedades y galería del programa.',
    medio: 'placeholder/novedad-1',
    diasAtras: 2,
    bloques: [
      {
        tipo: 'parrafo',
        texto:
          'El programa pone en marcha una plataforma propia para publicar lo que pasa adentro: eventos abiertos, logros de estudiantes y profesores, y material de las actividades del semestre.',
      },
      { tipo: 'titulo', texto: 'Qué trae esta primera versión', nivel: 2 },
      {
        tipo: 'lista',
        items: [
          'Agenda de eventos con fecha, lugar, modalidad y cupo.',
          'Novedades del programa, publicadas por el equipo de comunicaciones.',
          'Galería de fotos y videos organizada por actividad.',
          'Perfiles de graduados y su trayectoria profesional.',
        ],
      },
      {
        tipo: 'parrafo',
        texto: `${AVISO_PROVISIONAL} Las fotos definitivas reemplazarán las composiciones de color que se ven hoy.`,
      },
      {
        tipo: 'destacado',
        tono: 'amarillo',
        titulo: 'Contenido en construcción',
        texto:
          'Las secciones ya funcionan, pero los textos y las imágenes son de ejemplo mientras el programa prepara el material final.',
      },
    ],
  },
  {
    slug: 'estudiantes-presentan-proyectos-de-inteligencia-artificial',
    titulo: 'Estudiantes presentan sus proyectos de inteligencia artificial',
    resumen:
      'La muestra de fin de semestre reunió proyectos de visión por computador, procesamiento de lenguaje y analítica de datos.',
    medio: 'placeholder/novedad-2',
    diasAtras: 12,
    bloques: [
      {
        tipo: 'parrafo',
        texto:
          'Los equipos de la profundización en Inteligencia Artificial presentaron los proyectos del semestre ante profesores y empresas invitadas.',
      },
      {
        tipo: 'cifras',
        items: [
          { cifra: '18', etiqueta: 'Proyectos presentados' },
          { cifra: '54', etiqueta: 'Estudiantes participantes' },
          { cifra: '7', etiqueta: 'Empresas invitadas' },
        ],
      },
      {
        tipo: 'cita',
        texto:
          'Lo valioso no es el modelo que entrenaron, sino la pregunta que decidieron responder con él.',
        autor: 'Profesor del programa',
      },
      { tipo: 'parrafo', texto: AVISO_PROVISIONAL },
    ],
  },
  {
    slug: 'nueva-ruta-certificable-en-ciencia-de-datos',
    titulo: 'Nueva ruta certificable en Ciencia de Datos',
    resumen:
      'La ruta suma una certificación con empresa aliada y se puede tomar desde el quinto semestre.',
    medio: 'placeholder/novedad-3',
    diasAtras: 25,
    bloques: [
      {
        tipo: 'parrafo',
        texto:
          'La ruta en Ciencia de Datos se puede elegir desde el quinto semestre y termina con una certificación otorgada junto a una empresa aliada.',
      },
      {
        tipo: 'lista',
        items: [
          'Cuatro cursos encadenados, dos de ellos con proyecto con datos reales.',
          'Acompañamiento de un profesional de la empresa aliada.',
          'La certificación queda además del título de pregrado.',
        ],
      },
      { tipo: 'parrafo', texto: AVISO_PROVISIONAL },
    ],
  },
];

const EVENTOS = [
  {
    slug: 'open-house-ingenieria-de-sistemas',
    titulo: 'Open House de Ingeniería de Sistemas',
    resumen:
      'Una mañana en el campus para conocer el programa, hablar con profesores y recorrer los laboratorios.',
    medio: 'placeholder/evento-1',
    inicio: enDias(14, 8, 30),
    fin: enDias(14, 12, 0),
    lugar: 'Auditorio Varela, Universidad Icesi',
    modalidad: Modalidad.PRESENCIAL,
    cupo: 120,
    bloques: [
      {
        tipo: 'parrafo',
        texto:
          'El Open House es la actividad para quienes están decidiendo qué estudiar. Se recorre el campus, se habla con profesores y estudiantes, y se muestran proyectos del programa.',
      },
      { tipo: 'titulo', texto: 'Agenda', nivel: 2 },
      {
        tipo: 'lista',
        items: [
          '8:30 a. m. — Registro y bienvenida.',
          '9:00 a. m. — Presentación del programa y del plan de estudios.',
          '10:00 a. m. — Recorrido por laboratorios.',
          '11:00 a. m. — Muestra de proyectos de estudiantes.',
        ],
      },
      { tipo: 'parrafo', texto: AVISO_PROVISIONAL },
    ],
  },
  {
    slug: 'charla-que-hace-un-ingeniero-de-sistemas',
    titulo: 'Charla: ¿qué hace un ingeniero de sistemas?',
    resumen: 'Tres egresados cuentan en qué trabajan y cómo llegaron ahí. Abierta a colegios.',
    medio: 'placeholder/evento-2',
    inicio: enDias(28, 17, 0),
    fin: enDias(28, 18, 30),
    lugar: 'Transmisión en línea',
    modalidad: Modalidad.VIRTUAL,
    cupo: null,
    bloques: [
      {
        tipo: 'parrafo',
        texto:
          'Conversación con tres egresados que trabajan en desarrollo de software, datos y producto. Cuentan qué hacen en el día a día y qué les sirvió del pregrado.',
      },
      { tipo: 'parrafo', texto: AVISO_PROVISIONAL },
    ],
  },
  {
    slug: 'taller-de-programacion-para-colegios',
    titulo: 'Taller de programación para colegios',
    resumen:
      'Taller práctico de cuatro horas para estudiantes de décimo y once. Cupo limitado por colegio.',
    medio: 'placeholder/evento-3',
    inicio: enDias(45, 14, 0),
    fin: enDias(45, 18, 0),
    lugar: 'Laboratorio de Cómputo, Bloque B',
    modalidad: Modalidad.HIBRIDA,
    cupo: 30,
    bloques: [
      {
        tipo: 'parrafo',
        texto:
          'Un taller para empezar a programar desde cero: lógica, estructuras básicas y un proyecto pequeño que cada participante se lleva funcionando.',
      },
      {
        tipo: 'destacado',
        tono: 'verde',
        texto: 'No se necesita experiencia previa. Solo hay que llevar computador portátil.',
      },
    ],
  },
  {
    slug: 'muestra-de-proyectos-semestre-anterior',
    titulo: 'Muestra de proyectos del semestre anterior',
    resumen: 'Los proyectos finales de cursos de software, datos e inteligencia artificial.',
    medio: null,
    inicio: enDias(-30, 9, 0),
    fin: enDias(-30, 16, 0),
    lugar: 'Plazoleta central',
    modalidad: Modalidad.PRESENCIAL,
    cupo: null,
    bloques: [{ tipo: 'parrafo', texto: AVISO_PROVISIONAL }],
  },
  {
    slug: 'encuentro-de-egresados-2026',
    titulo: 'Encuentro de egresados 2026',
    resumen: 'Reencuentro anual de graduados del programa.',
    medio: null,
    inicio: enDias(-75, 18, 0),
    fin: enDias(-75, 21, 0),
    lugar: 'Casa Icesi',
    modalidad: Modalidad.PRESENCIAL,
    cupo: null,
    bloques: [{ tipo: 'parrafo', texto: AVISO_PROVISIONAL }],
  },
];

/**
 * Galerias con las fotos que entrego el programa.
 *
 * La de Madrid esta escrita aunque sus fotos todavia no se puedan preparar:
 * los originales son HEIC y libvips no trae el decodificador de HEVC. En
 * cuanto lleguen los JPG, `pnpm medios:preparar` los deja listos y esta
 * galeria se llena sola. Mientras tanto, `sembrarGalerias` la salta, porque
 * una galeria vacia en el sitio publico es peor que no tenerla.
 */
const GALERIAS = [
  {
    slug: 'mision-academica-argentina-2024',
    titulo: 'Misión académica a Argentina',
    descripcion:
      'Visitas a AWS, al centro de datos de IPLAN, a Datalytics y al Instituto Tecnológico de Buenos Aires.',
    orden: 1,
    items: [
      'programa/misiones/argentina-2024-aws',
      'programa/misiones/argentina-2024-itba',
      'programa/misiones/argentina-2024-datalytics',
      'programa/misiones/argentina-2024-datacenter-iplan',
    ],
  },
  {
    slug: 'mision-academica-madrid-2025',
    titulo: 'Misión académica a Madrid',
    descripcion: 'Visitas al BBVA y a la Universidad Politécnica de Madrid.',
    orden: 2,
    items: [
      'programa/misiones/madrid-2025-ciudad',
      'programa/misiones/madrid-2025-bbva',
      'programa/misiones/madrid-2025-upm',
      'programa/misiones/madrid-2025-upm-2',
    ],
  },
  {
    slug: 'maraton-nacional-de-programacion',
    titulo: 'Maratón Nacional de Programación',
    descripcion:
      'Los equipos del programa en la maratón que organizan ACIS y REDIS, clasificatoria de la International Collegiate Programming Contest.',
    orden: 3,
    items: [
      'programa/maratones/maraton-2026-equipo-verde',
      'programa/maratones/maraton-2026-equipo-naranja',
      'programa/maratones/maraton-2026-equipo-morado',
    ],
  },
  {
    slug: 'premios-y-reconocimientos',
    titulo: 'Premios y reconocimientos',
    descripcion: 'Distinciones que han recibido estudiantes del programa en concursos externos.',
    orden: 4,
    items: ['programa/premiaciones/huawei-ict-competition'],
  },
];

/**
 * Graduados con foto real.
 *
 * El nombre y el retrato son los que entrego la direccion del programa. El
 * cargo, la empresa y el testimonio no: nadie los entrego, y escribirlos aqui
 * seria inventar la trayectoria de una persona real. Van marcados con
 * `CARGO_PENDIENTE` para que quien abra el panel vea exactamente que falta,
 * en vez de encontrarse un dato plausible y darlo por bueno.
 */
const CARGO_PENDIENTE = 'Cargo por confirmar';
const EMPRESA_PENDIENTE = 'Empresa por confirmar';

const GRADUADOS = [
  {
    nombre: 'Grace Lewis',
    cargo: CARGO_PENDIENTE,
    empresa: EMPRESA_PENDIENTE,
    pais: null,
    testimonio: null,
    destacado: true,
    orden: 1,
    medio: 'programa/graduados/grace-lewis',
  },
  {
    nombre: 'Ana María Arango',
    cargo: CARGO_PENDIENTE,
    empresa: EMPRESA_PENDIENTE,
    pais: null,
    testimonio: null,
    destacado: true,
    orden: 2,
    medio: 'programa/graduados/ana-maria-arango',
  },
  {
    nombre: 'Diana Torres',
    cargo: CARGO_PENDIENTE,
    empresa: EMPRESA_PENDIENTE,
    pais: null,
    testimonio: null,
    destacado: false,
    orden: 3,
    medio: 'programa/graduados/diana-torres',
  },
  {
    nombre: 'Luis Miguel Paz',
    cargo: CARGO_PENDIENTE,
    empresa: EMPRESA_PENDIENTE,
    pais: null,
    testimonio: null,
    destacado: false,
    orden: 4,
    medio: 'programa/graduados/luis-miguel-paz',
  },
  {
    nombre: 'Miguel González',
    cargo: CARGO_PENDIENTE,
    empresa: EMPRESA_PENDIENTE,
    pais: null,
    testimonio: null,
    destacado: false,
    orden: 5,
    medio: 'programa/graduados/miguel-gonzalez',
  },
  {
    nombre: 'Nelson Quiñones',
    cargo: CARGO_PENDIENTE,
    empresa: EMPRESA_PENDIENTE,
    pais: null,
    testimonio: null,
    destacado: false,
    orden: 6,
    medio: 'programa/graduados/nelson-quinones',
  },
  {
    nombre: 'Sebastián Santamaría',
    cargo: CARGO_PENDIENTE,
    empresa: EMPRESA_PENDIENTE,
    pais: null,
    testimonio: null,
    destacado: false,
    orden: 7,
    medio: 'programa/graduados/sebastian-santamaria',
  },
];

const PAGINA_PROGRAMA = {
  slug: 'programa',
  titulo: 'Ingeniería de Sistemas',
  resumen:
    'Un plan de estudios que combina fundamentos de computación, desarrollo de software, datos e inteligencia artificial, con trayectorias que cada estudiante elige.',
  seoTitulo: 'El programa de Ingeniería de Sistemas',
  seoDescripcion:
    'Plan de estudios, trayectorias y perfil profesional del pregrado en Ingeniería de Sistemas de la Universidad Icesi.',
  bloques: [
    {
      tipo: 'parrafo',
      texto:
        'Ingeniería de Sistemas forma profesionales capaces de diseñar, construir y sostener sistemas de software, y de usar datos e inteligencia artificial para resolver problemas de las organizaciones.',
    },
    { tipo: 'titulo', texto: 'Cómo está organizado el plan', nivel: 2 },
    {
      tipo: 'parrafo',
      texto:
        'Los primeros semestres construyen la base: programación, matemáticas discretas, estructuras de datos y arquitectura de computadores. A partir de la mitad de la carrera cada estudiante elige trayectorias según el perfil que quiere.',
    },
    {
      tipo: 'lista',
      items: [
        'Fundamentos de computación y matemáticas.',
        'Desarrollo de software y arquitectura de sistemas.',
        'Datos, analítica e inteligencia artificial.',
        'Gestión de proyectos y trabajo con organizaciones reales.',
      ],
    },
    { tipo: 'titulo', texto: 'Perfil profesional', nivel: 2 },
    {
      tipo: 'parrafo',
      texto: `${AVISO_PROVISIONAL} El perfil definitivo lo redacta la dirección del programa.`,
    },
    {
      tipo: 'cita',
      texto:
        'La ingeniería de sistemas no es solo escribir código: es entender el problema antes de resolverlo.',
      autor: 'Dirección del programa',
    },
  ],
};

const TRAYECTORIAS = [
  {
    slug: 'profundizacion-inteligencia-artificial',
    nombre: 'Profundización en Inteligencia Artificial',
    tipo: 'PROFUNDIZACION' as const,
    descripcion:
      'Aprendizaje automático, visión por computador y procesamiento de lenguaje, con proyectos sobre datos reales.',
    certificacion: 'Trayectoria elegible con certificación',
    orden: 1,
  },
  {
    slug: 'ruta-desarrollo-de-software',
    nombre: 'Ruta en Desarrollo de Software',
    tipo: 'RUTA_CERTIFICABLE' as const,
    descripcion:
      'Arquitectura, calidad y despliegue de software, con prácticas de ingeniería que se usan en la industria.',
    certificacion: 'Certificación con empresa aliada',
    orden: 2,
  },
  {
    slug: 'ruta-ciencia-de-datos',
    nombre: 'Ruta en Ciencia de Datos',
    tipo: 'RUTA_CERTIFICABLE' as const,
    descripcion:
      'Modelado estadístico, ingeniería de datos y visualización, con un proyecto de analítica de extremo a extremo.',
    certificacion: 'Certificación con empresa aliada',
    orden: 3,
  },
  {
    slug: 'trayectoria-ciberseguridad',
    nombre: 'Trayectoria en Ciberseguridad',
    tipo: 'TRAYECTORIA_OPTATIVA' as const,
    descripcion:
      'Seguridad de aplicaciones, redes y gestión de riesgo, con laboratorios de ataque y defensa.',
    certificacion: null,
    orden: 4,
  },
];

const FORMULARIO_V1 = {
  version: 1,
  titulo: 'Cuestionario de inscripción',
  descripcion: 'Formulario placeholder. Las preguntas definitivas las define el programa.',
  activo: true,
  esquema: {
    pasos: [
      {
        id: 'datos-personales',
        titulo: 'Tus datos',
        campos: [
          { id: 'nombre', etiqueta: 'Nombres', tipo: 'texto', obligatorio: true },
          { id: 'apellido', etiqueta: 'Apellidos', tipo: 'texto', obligatorio: true },
          { id: 'email', etiqueta: 'Correo electrónico', tipo: 'email', obligatorio: true },
          { id: 'telefono', etiqueta: 'Teléfono', tipo: 'telefono', obligatorio: true },
          { id: 'ciudad', etiqueta: 'Ciudad', tipo: 'texto', obligatorio: true },
        ],
      },
      {
        id: 'formacion',
        titulo: 'Tu formación',
        campos: [
          { id: 'colegio', etiqueta: 'Colegio', tipo: 'texto', obligatorio: true },
          { id: 'anioGrado', etiqueta: 'Año de grado', tipo: 'numero', obligatorio: true },
          {
            id: 'interes',
            etiqueta: 'Qué te interesa del programa',
            tipo: 'seleccion',
            obligatorio: true,
            opciones: [
              'Desarrollo de software',
              'Inteligencia artificial',
              'Ciencia de datos',
              'Ciberseguridad',
              'Todavía no lo sé',
            ],
          },
        ],
      },
      {
        id: 'autorizacion',
        titulo: 'Autorización',
        campos: [
          {
            id: 'autorizaDatos',
            etiqueta:
              'Autorizo el tratamiento de mis datos personales conforme a la política de la Universidad Icesi (Ley 1581 de 2012).',
            tipo: 'casilla',
            obligatorio: true,
          },
        ],
      },
    ],
  },
};

/** Mapa publicId -> id para enlazar portadas sin volver a consultar. */
async function sembrarMedios(creadoPorId: string | null): Promise<Map<string, string>> {
  const mapa = new Map<string, string>();

  for (const medio of MEDIOS) {
    const fila = await prisma.medio.upsert({
      where: { publicId: medio.publicId },
      update: {
        url: medio.url,
        alt: medio.alt,
        credito: medio.credito,
        ancho: medio.ancho,
        alto: medio.alto,
        bytes: medio.bytes,
        tags: medio.tags,
      },
      create: { ...medio, creadoPorId },
    });
    mapa.set(medio.publicId, fila.id);
  }

  console.log(`Medios: ${MEDIOS.length} (${MEDIOS_REALES.length} fotos reales)`);
  return mapa;
}

/**
 * Quita lo que las fotos reales reemplazaron.
 *
 * Corre antes de sembrar para que una base sembrada con la version anterior
 * quede igual que una recien creada. Las galerias se borran por slug y se
 * llevan sus items; los medios, por prefijo de `publicId`.
 */
async function retirarPlaceholders(): Promise<void> {
  const galerias = await prisma.galeria.deleteMany({
    where: { slug: { in: GALERIAS_RETIRADAS } },
  });

  const medios = await prisma.medio.deleteMany({
    where: {
      OR: PREFIJOS_DE_MEDIO_RETIRADOS.map((prefijo) => ({ publicId: { startsWith: prefijo } })),
    },
  });

  if (galerias.count > 0 || medios.count > 0) {
    console.log(`Retirados: ${galerias.count} galería(s) y ${medios.count} medio(s) provisionales`);
  }
}

async function sembrarNovedades(medios: Map<string, string>, autorId: string | null) {
  for (const novedad of NOVEDADES) {
    const datos = {
      titulo: novedad.titulo,
      resumen: novedad.resumen,
      cuerpo: { bloques: novedad.bloques },
      estado: EstadoContenido.PUBLICADO,
      publicadoEn: enDias(-novedad.diasAtras, 10),
      portadaId: medios.get(novedad.medio) ?? null,
      autorId,
    };

    await prisma.novedad.upsert({
      where: { slug: novedad.slug },
      update: datos,
      create: { slug: novedad.slug, ...datos },
    });
  }
  console.log(`Novedades: ${NOVEDADES.length}`);
}

async function sembrarEventos(medios: Map<string, string>) {
  for (const evento of EVENTOS) {
    const datos = {
      titulo: evento.titulo,
      resumen: evento.resumen,
      descripcion: { bloques: evento.bloques },
      inicioEn: evento.inicio,
      finEn: evento.fin,
      lugar: evento.lugar,
      modalidad: evento.modalidad,
      cupo: evento.cupo,
      estado: EstadoContenido.PUBLICADO,
      portadaId: evento.medio ? (medios.get(evento.medio) ?? null) : null,
    };

    await prisma.evento.upsert({
      where: { slug: evento.slug },
      update: datos,
      create: { slug: evento.slug, ...datos },
    });
  }
  console.log(`Eventos: ${EVENTOS.length}`);
}

async function sembrarGalerias(medios: Map<string, string>) {
  let sembradas = 0;

  for (const galeria of GALERIAS) {
    const disponibles = galeria.items.filter((publicId) => medios.has(publicId));

    // Una galeria sin ninguna foto preparada no se crea: en el sitio seria un
    // enlace a una pagina en blanco. Entra sola cuando lleguen sus originales.
    if (disponibles.length === 0) {
      console.log(`Galería "${galeria.slug}": sin fotos preparadas, se omite`);
      continue;
    }

    sembradas += 1;

    const fila = await prisma.galeria.upsert({
      where: { slug: galeria.slug },
      update: {
        titulo: galeria.titulo,
        descripcion: galeria.descripcion,
        orden: galeria.orden,
        estado: EstadoContenido.PUBLICADO,
      },
      create: {
        slug: galeria.slug,
        titulo: galeria.titulo,
        descripcion: galeria.descripcion,
        orden: galeria.orden,
        estado: EstadoContenido.PUBLICADO,
      },
    });

    for (const [indice, publicId] of disponibles.entries()) {
      const medioId = medios.get(publicId)!;

      // La llave unica es (galeriaId, medioId): reordenar no duplica items.
      await prisma.itemGaleria.upsert({
        where: { galeriaId_medioId: { galeriaId: fila.id, medioId } },
        update: { orden: indice },
        create: { galeriaId: fila.id, medioId, orden: indice },
      });
    }
  }
  console.log(`Galerías: ${sembradas} de ${GALERIAS.length}`);
}

/**
 * Los graduados no tienen slug ni otra llave natural, asi que la idempotencia
 * se apoya en `orden`, que en estos datos de ejemplo es unico.
 */
async function sembrarGraduados(medios: Map<string, string>) {
  for (const graduado of GRADUADOS) {
    const datos = {
      nombre: graduado.nombre,
      cargo: graduado.cargo,
      empresa: graduado.empresa,
      pais: graduado.pais,
      testimonio: graduado.testimonio,
      destacado: graduado.destacado,
      orden: graduado.orden,
      estado: EstadoContenido.PUBLICADO,
      fotoId: medios.get(graduado.medio) ?? null,
    };

    const existente = await prisma.graduado.findFirst({ where: { orden: graduado.orden } });
    if (existente) {
      await prisma.graduado.update({ where: { id: existente.id }, data: datos });
    } else {
      await prisma.graduado.create({ data: datos });
    }
  }
  console.log(`Graduados: ${GRADUADOS.length}`);
}

async function main(): Promise<void> {
  const adminId = await crearAdministrador();

  for (const { soloCrear, ...item } of CONFIGURACION) {
    await prisma.configuracion.upsert({
      where: { clave: item.clave },
      update: soloCrear ? {} : { valor: item.valor, descripcion: item.descripcion },
      create: item,
    });
  }
  console.log(`Configuración: ${CONFIGURACION.length} claves`);

  for (const trayectoria of TRAYECTORIAS) {
    const datos = { ...trayectoria, estado: EstadoContenido.PUBLICADO };
    await prisma.trayectoria.upsert({
      where: { slug: trayectoria.slug },
      update: datos,
      create: datos,
    });
  }
  console.log(`Trayectorias: ${TRAYECTORIAS.length}`);

  await retirarPlaceholders();

  const medios = await sembrarMedios(adminId);
  await sembrarNovedades(medios, adminId);
  await sembrarEventos(medios);
  await sembrarGalerias(medios);
  await sembrarGraduados(medios);

  await prisma.pagina.upsert({
    where: { slug: PAGINA_PROGRAMA.slug },
    update: {
      titulo: PAGINA_PROGRAMA.titulo,
      resumen: PAGINA_PROGRAMA.resumen,
      bloques: PAGINA_PROGRAMA.bloques,
      seoTitulo: PAGINA_PROGRAMA.seoTitulo,
      seoDescripcion: PAGINA_PROGRAMA.seoDescripcion,
      estado: EstadoContenido.PUBLICADO,
      publicadoEn: new Date(),
      actualizadoPorId: adminId,
    },
    create: {
      ...PAGINA_PROGRAMA,
      estado: EstadoContenido.PUBLICADO,
      publicadoEn: new Date(),
      actualizadoPorId: adminId,
    },
  });
  console.log('Página "programa" publicada');

  await prisma.formularioInscripcion.upsert({
    where: { version: FORMULARIO_V1.version },
    update: FORMULARIO_V1,
    create: FORMULARIO_V1,
  });
  console.log('Formulario de inscripción v1 listo');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error: unknown) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
