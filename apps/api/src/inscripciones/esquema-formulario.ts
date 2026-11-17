import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';

/**
 * Formulario de inscripcion versionado.
 *
 * Las preguntas viven en `FormularioInscripcion.esquema` (columna Json), no en
 * el codigo: el programa puede cambiarlas sin migrar la base, y cada
 * inscripcion queda atada a la version con la que se llenó.
 *
 * El precio de esa flexibilidad es que las respuestas no se pueden validar con
 * un DTO fijo. Este archivo hace las dos mitades del trabajo:
 *
 * 1. valida que el esquema guardado tenga la forma esperada (si alguien guarda
 *    basura, el formulario no se publica a medias), y
 * 2. valida las respuestas contra ese esquema, campo por campo.
 *
 * La validacion de respuestas vive solo aqui, del lado del servidor. La web
 * pinta los campos con sus atributos nativos (`required`, `type`), pero no
 * repite estas reglas: duplicarlas garantizaria que algun dia dejen de
 * coincidir.
 */

export const TIPOS_CAMPO = [
  'texto',
  'parrafo',
  'email',
  'telefono',
  'numero',
  'seleccion',
  'casilla',
] as const;

export type TipoCampo = (typeof TIPOS_CAMPO)[number];

const esquemaCampo = z
  .object({
    id: z.string().min(1).max(60),
    etiqueta: z.string().min(1).max(400),
    tipo: z.enum(TIPOS_CAMPO),
    obligatorio: z.boolean().optional().default(false),
    ayuda: z.string().max(300).optional(),
    opciones: z.array(z.string().min(1).max(160)).optional(),
  })
  .refine((campo) => campo.tipo !== 'seleccion' || (campo.opciones?.length ?? 0) > 0, {
    message: 'Un campo de selección necesita opciones',
  });

const esquemaPaso = z.object({
  id: z.string().min(1).max(60),
  titulo: z.string().min(1).max(160),
  descripcion: z.string().max(400).optional(),
  campos: z.array(esquemaCampo).min(1),
});

export const esquemaFormulario = z.object({
  pasos: z.array(esquemaPaso).min(1),
});

export type Campo = z.infer<typeof esquemaCampo>;
export type Paso = z.infer<typeof esquemaPaso>;
export type EsquemaFormulario = z.infer<typeof esquemaFormulario>;

/** Lee el esquema guardado. Lanza si no tiene la forma esperada. */
export function leerEsquema(valor: unknown): EsquemaFormulario {
  const resultado = esquemaFormulario.safeParse(valor);
  if (!resultado.success) {
    throw new BadRequestException('El formulario de inscripción está mal definido');
  }
  return resultado.data;
}

export function camposDelEsquema(esquema: EsquemaFormulario): Campo[] {
  return esquema.pasos.flatMap((paso) => paso.campos);
}

const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TELEFONO = /^[0-9+\s()-]{7,20}$/;

/** Valida un valor contra la definicion de su campo. Devuelve el error o null. */
function revisarCampo(campo: Campo, valor: unknown): string | null {
  const vacio =
    valor === undefined ||
    valor === null ||
    (typeof valor === 'string' && valor.trim() === '') ||
    (campo.tipo === 'casilla' && valor === false);

  if (vacio) {
    return campo.obligatorio ? `"${campo.etiqueta}" es obligatorio` : null;
  }

  switch (campo.tipo) {
    case 'texto':
    case 'parrafo':
      if (typeof valor !== 'string') return `"${campo.etiqueta}" debe ser texto`;
      if (valor.length > (campo.tipo === 'parrafo' ? 2000 : 300)) {
        return `"${campo.etiqueta}" es demasiado largo`;
      }
      return null;

    case 'email':
      if (typeof valor !== 'string' || !CORREO.test(valor)) {
        return `"${campo.etiqueta}" debe ser un correo valido`;
      }
      return null;

    case 'telefono':
      if (typeof valor !== 'string' || !TELEFONO.test(valor)) {
        return `"${campo.etiqueta}" debe ser un telefono valido`;
      }
      return null;

    case 'numero': {
      const numero = typeof valor === 'number' ? valor : Number(valor);
      if (!Number.isFinite(numero)) return `"${campo.etiqueta}" debe ser un numero`;
      return null;
    }

    case 'seleccion':
      if (typeof valor !== 'string' || !campo.opciones?.includes(valor)) {
        return `"${campo.etiqueta}" tiene un valor que no esta entre las opciones`;
      }
      return null;

    case 'casilla':
      if (typeof valor !== 'boolean') return `"${campo.etiqueta}" debe marcarse o dejarse vacio`;
      return null;
  }
}

export type RespuestasValidadas = Record<string, string | number | boolean>;

/**
 * Valida las respuestas y devuelve solo los campos que el esquema declara.
 *
 * Descartar lo que no esta en el esquema evita que alguien infle la fila con
 * datos que nadie pidio: el JSON libre no es excusa para guardar cualquier
 * cosa que llegue en el cuerpo de la peticion.
 */
export function validarRespuestas(
  esquema: EsquemaFormulario,
  respuestas: Record<string, unknown>,
): RespuestasValidadas {
  const errores: string[] = [];
  const limpias: RespuestasValidadas = {};

  for (const campo of camposDelEsquema(esquema)) {
    const valor = respuestas[campo.id];
    const error = revisarCampo(campo, valor);

    if (error) {
      errores.push(error);
      continue;
    }

    if (valor === undefined || valor === null || valor === '') continue;

    if (campo.tipo === 'numero') {
      limpias[campo.id] = typeof valor === 'number' ? valor : Number(valor);
    } else if (campo.tipo === 'casilla') {
      limpias[campo.id] = Boolean(valor);
    } else if (typeof valor === 'string') {
      // Los demas tipos ya pasaron por revisarCampo, que exige texto.
      limpias[campo.id] = valor.trim();
    }
  }

  if (errores.length > 0) throw new BadRequestException(errores);

  return limpias;
}
