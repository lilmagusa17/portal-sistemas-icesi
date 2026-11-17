/**
 * Datos placeholder para desarrollo. El contenido real lo carga el programa
 * desde el panel administrativo (Fase 11 del plan).
 *
 * Es idempotente: se puede correr varias veces sin duplicar.
 */
import { hash } from '@node-rs/argon2';
import { EstadoUsuario, PrismaClient, Rol } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Administrador inicial. Las credenciales salen del entorno
 * (SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD, definidas en .env.example).
 * La contrasena se cambia desde el panel en el primer ingreso.
 */
async function crearAdministrador(): Promise<void> {
  const email = (process.env.SEED_ADMIN_EMAIL ?? 'admin@icesi.edu.co').toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!password || password.length < 12) {
    console.warn('SEED_ADMIN_PASSWORD ausente o muy corta: no se crea el administrador.');
    return;
  }

  const existente = await prisma.usuario.findUnique({ where: { email } });
  if (existente) {
    console.log(`Administrador ya existe: ${email}`);
    return;
  }

  await prisma.usuario.create({
    data: {
      email,
      passwordHash: await hash(password),
      nombre: 'Administracion',
      apellido: 'Ingenieria de Sistemas',
      rol: Rol.ADMIN,
      estado: EstadoUsuario.ACTIVO,
      emailVerificadoEn: new Date(),
    },
  });

  console.log(`Administrador creado: ${email}`);
}

const CONFIGURACION = [
  {
    clave: 'contacto',
    descripcion: 'Datos de contacto que se muestran en el pie y en la pagina de contacto',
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
    descripcion: 'Datos del programa que se repiten en varias paginas',
    valor: {
      nombre: 'Pregrado en Ingenieria de Sistemas',
      profundizacion: 'Inteligencia Artificial',
      snies: '54021',
      duracionSemestres: 9,
      creditos: 144,
      titulo: 'Ingeniero(a) de Sistemas',
      acreditacion: 'Acreditacion Internacional ABET',
      facultad: 'Facultad Barberi de Ingenieria, Diseno y Ciencias Aplicadas',
    },
  },
];

const TRAYECTORIAS = [
  {
    slug: 'profundizacion-inteligencia-artificial',
    nombre: 'Profundizacion en Inteligencia Artificial',
    tipo: 'PROFUNDIZACION' as const,
    descripcion: 'Texto placeholder. Pendiente de contenido del programa.',
    certificacion: 'Trayectoria elegible con certificacion',
    orden: 1,
  },
  {
    slug: 'ruta-desarrollo-de-software',
    nombre: 'Ruta en Desarrollo de Software',
    tipo: 'RUTA_CERTIFICABLE' as const,
    descripcion: 'Texto placeholder. Pendiente de contenido del programa.',
    certificacion: 'Certificacion con empresa aliada',
    orden: 2,
  },
  {
    slug: 'ruta-ciencia-de-datos',
    nombre: 'Ruta en Ciencia de Datos',
    tipo: 'RUTA_CERTIFICABLE' as const,
    descripcion: 'Texto placeholder. Pendiente de contenido del programa.',
    certificacion: 'Certificacion con empresa aliada',
    orden: 3,
  },
];

const FORMULARIO_V1 = {
  version: 1,
  titulo: 'Cuestionario de inscripcion',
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
          { id: 'email', etiqueta: 'Correo electronico', tipo: 'email', obligatorio: true },
          { id: 'telefono', etiqueta: 'Telefono', tipo: 'telefono', obligatorio: true },
          { id: 'ciudad', etiqueta: 'Ciudad', tipo: 'texto', obligatorio: true },
        ],
      },
      {
        id: 'formacion',
        titulo: 'Tu formacion',
        campos: [
          { id: 'colegio', etiqueta: 'Colegio', tipo: 'texto', obligatorio: true },
          { id: 'anioGrado', etiqueta: 'Ano de grado', tipo: 'numero', obligatorio: true },
          {
            id: 'interes',
            etiqueta: 'Que te interesa del programa',
            tipo: 'seleccion',
            obligatorio: true,
            opciones: [
              'Desarrollo de software',
              'Inteligencia artificial',
              'Ciencia de datos',
              'Ciberseguridad',
              'Todavia no lo se',
            ],
          },
        ],
      },
      {
        id: 'autorizacion',
        titulo: 'Autorizacion',
        campos: [
          {
            id: 'autorizaDatos',
            etiqueta:
              'Autorizo el tratamiento de mis datos personales conforme a la politica de la Universidad Icesi (Ley 1581 de 2012).',
            tipo: 'casilla',
            obligatorio: true,
          },
        ],
      },
    ],
  },
};

async function main(): Promise<void> {
  await crearAdministrador();

  for (const item of CONFIGURACION) {
    await prisma.configuracion.upsert({
      where: { clave: item.clave },
      update: { valor: item.valor, descripcion: item.descripcion },
      create: item,
    });
  }
  console.log(`Configuracion: ${CONFIGURACION.length} claves`);

  for (const trayectoria of TRAYECTORIAS) {
    await prisma.trayectoria.upsert({
      where: { slug: trayectoria.slug },
      update: trayectoria,
      create: trayectoria,
    });
  }
  console.log(`Trayectorias: ${TRAYECTORIAS.length}`);

  await prisma.formularioInscripcion.upsert({
    where: { version: FORMULARIO_V1.version },
    update: FORMULARIO_V1,
    create: FORMULARIO_V1,
  });
  console.log('Formulario de inscripcion v1 listo');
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
