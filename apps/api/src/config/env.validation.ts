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

  // Usuario administrador que crea el seed
  SEED_ADMIN_EMAIL: z.string().email().default('admin@icesi.edu.co'),
  SEED_ADMIN_PASSWORD: z.string().min(12).default('CambiaEstaClave2026'),
});

export type Entorno = z.infer<typeof esquemaEntorno>;

export function validarEntorno(config: Record<string, unknown>): Entorno {
  const resultado = esquemaEntorno.safeParse(config);

  if (!resultado.success) {
    const detalle = resultado.error.issues
      .map((problema) => `  - ${problema.path.join('.')}: ${problema.message}`)
      .join('\n');
    throw new Error(`Variables de entorno invalidas:\n${detalle}`);
  }

  return resultado.data;
}
