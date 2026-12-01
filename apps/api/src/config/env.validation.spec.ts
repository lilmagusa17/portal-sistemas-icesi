import { validarEntorno } from './env.validation';

const SECRETO = 'a'.repeat(40);

/** Lo minimo que la API exige para arrancar. */
function entornoBase(extra: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    DATABASE_URL: 'postgresql://usuario:clave@localhost:5432/base?schema=public',
    JWT_ACCESS_SECRET: SECRETO,
    JWT_REFRESH_SECRET: SECRETO,
    ...extra,
  };
}

describe('validarEntorno', () => {
  it('llena los valores por omision en desarrollo', () => {
    const entorno = validarEntorno(entornoBase());

    expect(entorno.NODE_ENV).toBe('development');
    expect(entorno.PORT).toBe(3001);
    expect(entorno.WEB_ORIGIN).toBe('http://localhost:3000');
    expect(entorno.COOKIE_SEGURA).toBe(false);
  });

  it('exige un secreto largo de verdad', () => {
    expect(() => validarEntorno(entornoBase({ JWT_ACCESS_SECRET: 'corto' }))).toThrow(
      /JWT_ACCESS_SECRET/,
    );
  });

  it('convierte COOKIE_SEGURA de texto a booleano', () => {
    expect(validarEntorno(entornoBase({ COOKIE_SEGURA: 'true' })).COOKIE_SEGURA).toBe(true);
  });

  describe('en produccion', () => {
    const produccion = (extra: Record<string, unknown> = {}) =>
      entornoBase({
        NODE_ENV: 'production',
        COOKIE_SEGURA: 'true',
        WEB_ORIGIN: 'https://sistemas.icesi.edu.co',
        SEED_ADMIN_PASSWORD: 'UnaClaveQueSiEsSecreta2026',
        ...extra,
      });

    it('acepta una configuracion completa', () => {
      expect(() => validarEntorno(produccion())).not.toThrow();
    });

    // Cookie de sesion sin HTTPS es la sesion viajando en claro.
    it('no arranca con cookies inseguras', () => {
      expect(() => validarEntorno(produccion({ COOKIE_SEGURA: 'false' }))).toThrow(/COOKIE_SEGURA/);
    });

    it('no arranca con la web en http', () => {
      expect(() =>
        validarEntorno(produccion({ WEB_ORIGIN: 'http://sistemas.icesi.edu.co' })),
      ).toThrow(/WEB_ORIGIN/);
    });

    // La contrasena de ejemplo esta escrita en el repositorio.
    it('no arranca con la contrasena de ejemplo del seed', () => {
      expect(() =>
        validarEntorno(produccion({ SEED_ADMIN_PASSWORD: 'CambiaEstaClave2026' })),
      ).toThrow(/SEED_ADMIN_PASSWORD/);
    });
  });
});
