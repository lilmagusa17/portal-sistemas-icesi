/**
 * Datos placeholder para desarrollo. El contenido real lo carga el programa
 * desde el panel administrativo (Fase 11 del plan).
 *
 * Es idempotente: se puede correr varias veces sin duplicar. Los medios se
 * identifican por `publicId`, los contenidos por `slug` y la configuracion por
 * `clave`, asi que cada corrida actualiza en vez de insertar de nuevo.
 *
 * Las imagenes apuntan a los SVG de `apps/web/public/placeholders`: son rutas
 * relativas servidas por la web, no archivos subidos. Cuando la Fase 9 monte
 * Cloudinary y la Fase 11 cargue las fotos reales, estas filas se reemplazan.
 */
import { hash } from '@node-rs/argon2';
import {
  EstadoContenido,
  EstadoUsuario,
  Modalidad,
  PrismaClient,
  Rol,
  TipoMedio,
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

const CONFIGURACION = [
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
];

/**
 * Medios provisionales. `publicId` hace de llave estable y `alt` es obligatorio
 * en el modelo, asi que incluso los placeholders llevan texto alternativo.
 */
const MEDIOS = [
  ...[1, 2, 3].map((n) => ({
    publicId: `placeholder/novedad-${n}`,
    url: `/placeholders/novedad-${n}.svg`,
    tipo: TipoMedio.IMAGEN,
    alt: 'Imagen provisional con una composición geométrica en los colores de la Universidad Icesi',
    ancho: 1200,
    alto: 675,
    tags: ['placeholder', 'novedad'],
  })),
  ...[1, 2, 3].map((n) => ({
    publicId: `placeholder/evento-${n}`,
    url: `/placeholders/evento-${n}.svg`,
    tipo: TipoMedio.IMAGEN,
    alt: 'Imagen provisional de evento con una composición geométrica en los colores de la Universidad',
    ancho: 1200,
    alto: 675,
    tags: ['placeholder', 'evento'],
  })),
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({
    publicId: `placeholder/galeria-${n}`,
    url: `/placeholders/galeria-${n}.svg`,
    tipo: TipoMedio.IMAGEN,
    alt: 'Imagen provisional de la galería del programa',
    ancho: 1200,
    alto: 900,
    tags: ['placeholder', 'galeria'],
  })),
  ...[1, 2, 3, 4].map((n) => ({
    publicId: `placeholder/graduado-${n}`,
    url: `/placeholders/graduado-${n}.svg`,
    tipo: TipoMedio.IMAGEN,
    alt: 'Retrato provisional de un graduado del programa',
    ancho: 800,
    alto: 800,
    tags: ['placeholder', 'graduado'],
  })),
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

const GALERIAS = [
  {
    slug: 'laboratorios-y-espacios',
    titulo: 'Laboratorios y espacios',
    descripcion:
      'Los espacios donde se dictan los cursos del programa: cómputo, redes y trabajo en equipo.',
    orden: 1,
    items: ['placeholder/galeria-1', 'placeholder/galeria-2', 'placeholder/galeria-3'],
  },
  {
    slug: 'proyectos-de-estudiantes',
    titulo: 'Proyectos de estudiantes',
    descripcion: 'Trabajos finales de curso y proyectos de grado del último año.',
    orden: 2,
    items: ['placeholder/galeria-4', 'placeholder/galeria-5', 'placeholder/galeria-6'],
  },
  {
    slug: 'vida-del-programa',
    titulo: 'Vida del programa',
    descripcion: 'Actividades, salidas académicas y encuentros con egresados.',
    orden: 3,
    items: ['placeholder/galeria-7', 'placeholder/galeria-8', 'placeholder/galeria-9'],
  },
];

const GRADUADOS = [
  {
    nombre: 'Nombre Apellido',
    cargo: 'Ingeniera de software',
    empresa: 'Empresa de tecnología',
    pais: 'Colombia',
    testimonio:
      'Testimonio provisional. El programa recogerá los testimonios reales de sus egresados.',
    destacado: true,
    orden: 1,
    medio: 'placeholder/graduado-1',
  },
  {
    nombre: 'Nombre Apellido',
    cargo: 'Científico de datos',
    empresa: 'Banco nacional',
    pais: 'Colombia',
    testimonio: 'Testimonio provisional.',
    destacado: true,
    orden: 2,
    medio: 'placeholder/graduado-2',
  },
  {
    nombre: 'Nombre Apellido',
    cargo: 'Líder de producto',
    empresa: 'Startup regional',
    pais: 'México',
    testimonio: null,
    destacado: false,
    orden: 3,
    medio: 'placeholder/graduado-3',
  },
  {
    nombre: 'Nombre Apellido',
    cargo: 'Consultora en analítica',
    empresa: 'Consultora internacional',
    pais: 'España',
    testimonio: null,
    destacado: false,
    orden: 4,
    medio: 'placeholder/graduado-4',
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
      update: { url: medio.url, alt: medio.alt, tags: medio.tags },
      create: { ...medio, creadoPorId },
    });
    mapa.set(medio.publicId, fila.id);
  }

  console.log(`Medios: ${MEDIOS.length}`);
  return mapa;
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
  for (const galeria of GALERIAS) {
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

    for (const [indice, publicId] of galeria.items.entries()) {
      const medioId = medios.get(publicId);
      if (!medioId) continue;

      // La llave unica es (galeriaId, medioId): reordenar no duplica items.
      await prisma.itemGaleria.upsert({
        where: { galeriaId_medioId: { galeriaId: fila.id, medioId } },
        update: { orden: indice },
        create: { galeriaId: fila.id, medioId, orden: indice },
      });
    }
  }
  console.log(`Galerías: ${GALERIAS.length}`);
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

  for (const item of CONFIGURACION) {
    await prisma.configuracion.upsert({
      where: { clave: item.clave },
      update: { valor: item.valor, descripcion: item.descripcion },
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
