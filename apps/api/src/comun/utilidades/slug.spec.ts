import { aSlug, slugUnico } from './slug';

describe('aSlug', () => {
  it('quita tildes y pasa a minusculas', () => {
    expect(aSlug('Ingeniería de Sistemas')).toBe('ingenieria-de-sistemas');
  });

  it('colapsa signos y espacios en un solo guion', () => {
    expect(aSlug('¡Open House 26-1!  ¿Vienes?')).toBe('open-house-26-1-vienes');
  });

  it('no deja guiones sueltos en los extremos', () => {
    expect(aSlug('  --Charla de egresados--  ')).toBe('charla-de-egresados');
  });

  it('conserva la ene como n', () => {
    expect(aSlug('Diseño de interfaces')).toBe('diseno-de-interfaces');
  });

  it('corta a 80 caracteres', () => {
    expect(aSlug('a'.repeat(200)).length).toBe(80);
  });
});

describe('slugUnico', () => {
  it('devuelve el slug base cuando esta libre', async () => {
    const slug = await slugUnico('Plan de estudios', () => Promise.resolve(false));
    expect(slug).toBe('plan-de-estudios');
  });

  it('agrega sufijo numerico cuando ya existe', async () => {
    const ocupados = new Set(['plan-de-estudios', 'plan-de-estudios-2']);
    const slug = await slugUnico('Plan de estudios', (candidato) =>
      Promise.resolve(ocupados.has(candidato)),
    );
    expect(slug).toBe('plan-de-estudios-3');
  });

  it('usa un slug de reserva cuando el titulo no deja caracteres utiles', async () => {
    const slug = await slugUnico('!!!', () => Promise.resolve(false));
    expect(slug).toBe('sin-titulo');
  });
});
