import { z } from 'zod';

/**
 * Bloques de contenido de forma libre.
 *
 * Las columnas `Pagina.bloques` y `Novedad.cuerpo` son `Json` en la base: eso
 * permite cambiar la estructura de una pagina sin migrar, pero deja al sitio
 * publico expuesto a leer algo que no entiende. Por eso el contenido se valida
 * con este esquema al renderizar: lo que no encaja se descarta en vez de
 * tumbar la pagina.
 *
 * El editor del panel (Fase 7) valida con el mismo esquema al guardar.
 */

export const esquemaBloque = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('parrafo'), texto: z.string() }),
  z.object({
    tipo: z.literal('titulo'),
    texto: z.string(),
    nivel: z.union([z.literal(2), z.literal(3)]).optional(),
  }),
  z.object({ tipo: z.literal('lista'), items: z.array(z.string()) }),
  z.object({ tipo: z.literal('cita'), texto: z.string(), autor: z.string().optional() }),
  z.object({
    tipo: z.literal('destacado'),
    texto: z.string(),
    titulo: z.string().optional(),
    tono: z.enum(['amarillo', 'verde', 'naranja']).optional(),
  }),
  z.object({
    tipo: z.literal('cifras'),
    items: z.array(z.object({ cifra: z.string(), etiqueta: z.string() })),
  }),
]);

export type Bloque = z.infer<typeof esquemaBloque>;

/** Un documento es un arreglo de bloques; se acepta vacio. */
export const esquemaDocumento = z.array(esquemaBloque);

/**
 * Normaliza el contenido guardado a un arreglo de bloques validos.
 *
 * Acepta las dos formas que existen en la base: el arreglo de `Pagina.bloques`
 * y el objeto `{ bloques: [...] }` de `Novedad.cuerpo`. Los bloques que no
 * pasan el esquema se omiten uno a uno, asi un bloque corrupto no borra el
 * resto del articulo.
 */
export function leerBloques(valor: unknown): Bloque[] {
  const crudos = Array.isArray(valor)
    ? valor
    : typeof valor === 'object' &&
        valor !== null &&
        Array.isArray((valor as { bloques?: unknown }).bloques)
      ? (valor as { bloques: unknown[] }).bloques
      : [];

  const validos: Bloque[] = [];
  for (const crudo of crudos) {
    const resultado = esquemaBloque.safeParse(crudo);
    if (resultado.success) validos.push(resultado.data);
  }
  return validos;
}
