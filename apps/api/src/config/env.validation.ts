import { z } from 'zod';

const secreto = z
  .string()
  .min(32, 'debe tener al menos 32 caracteres para ser un secreto razonable');

export const esquemaEntorno = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3001),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL es obligatoria'),
  WEB_ORIGIN: z.string().url().default('http://localhost:3000'),

  // Autenticacion
  JWT_ACCESS_SECRET: secreto,
  JWT_REFRESH_SECRET: secreto,
  JWT_ACCESS_TTL: z.string().default('15m'),
  JWT_REFRESH_TTL_DIAS: z.coerce.number().int().positive().default(7),
  COOKIE_SEGURA: z
    .enum(['true', 'false'])
    .default('false')
    .transform((valor) => valor === 'true'),

  // Correo (sin clave, los mensajes quedan en el log del servidor)
  RESEND_API_KEY: z.string().optional(),
  CORREO_REMITENTE: z.string().default('Ingenieria de Sistemas <no-responder@icesi.edu.co>'),

  // Medios. Sin estas tres variables la subida directa queda apagada y la
  // biblioteca solo registra archivos ya alojados por URL.
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  CLOUDINARY_CARPETA: z.string().default('sistemas'),

  // Errores en produccion. Sin DSN no se reporta a ninguna parte y queda en el
  // log, que es lo que se quiere en local.
  SENTRY_DSN: z.string().url().optional(),

  // Usuario administrador que crea el seed
  SEED_ADMIN_EMAIL: z.string().email().default('admin@icesi.edu.co'),
  SEED_ADMIN_PASSWORD: z.string().min(12).default('CambiaEstaClave2026'),
});

/** Contrasena de ejemplo del seed: sirve en local, nunca en produccion. */
const CLAVE_DE_EJEMPLO = 'CambiaEstaClave2026';

export type Entorno = z.infer<typeof esquemaEntorno>;

/**
 * Lo que en local es una comodidad y en produccion es un agujero.
 *
 * Son valores por omision pensados para que `pnpm dev` arranque sin configurar
 * nada. Desplegados tal cual significan cookies de sesion viajando en claro y
 * un administrador con la contrasena que esta escrita en el repositorio. Mejor
 * que la API no suba a que suba asi.
 */
const esquemaProduccion = esquemaEntorno.superRefine((valores, ctx) => {
  if (valores.NODE_ENV !== 'production') return;

  if (!valores.COOKIE_SEGURA) {
    ctx.addIssue({
      code: 'custom',
      path: ['COOKIE_SEGURA'],
      message: 'en produccion tiene que ser "true": las cookies de sesion exigen HTTPS',
    });
  }

  if (!valores.WEB_ORIGIN.startsWith('https://')) {
    ctx.addIssue({
      code: 'custom',
      path: ['WEB_ORIGIN'],
      message: 'en produccion tiene que ser una direccion https',
    });
  }

  if (valores.SEED_ADMIN_PASSWORD === CLAVE_DE_EJEMPLO) {
    ctx.addIssue({
      code: 'custom',
      path: ['SEED_ADMIN_PASSWORD'],
      message: 'en produccion no puede quedar la contrasena de ejemplo',
    });
  }
});

export function validarEntorno(config: Record<string, unknown>): Entorno {
  const resultado = esquemaProduccion.safeParse(config);

  if (!resultado.success) {
    const detalle = resultado.error.issues
      .map((problema) => `  - ${problema.path.join('.')}: ${problema.message}`)
      .join('\n');
    throw new Error(`Variables de entorno invalidas:\n${detalle}`);
  }

  return resultado.data;
}
