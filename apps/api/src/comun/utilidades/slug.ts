/**
 * Convierte un texto en slug: minusculas, sin tildes, separado por guiones.
 * "Ingeniería de Sistemas 2026" -> "ingenieria-de-sistemas-2026"
 */
export function aSlug(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

/**
 * Devuelve un slug libre, agregando sufijo numerico si ya existe.
 * `existe` consulta la tabla correspondiente.
 */
export async function slugUnico(
  texto: string,
  existe: (slug: string) => Promise<boolean>,
): Promise<string> {
  const base = aSlug(texto) || 'sin-titulo';
  let candidato = base;
  let sufijo = 2;

  while (await existe(candidato)) {
    candidato = `${base}-${sufijo}`;
    sufijo += 1;
    if (sufijo > 999) throw new Error(`No se pudo generar un slug unico para "${texto}"`);
  }

  return candidato;
}
