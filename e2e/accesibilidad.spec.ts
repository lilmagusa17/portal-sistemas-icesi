import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

/**
 * Revision automatica de accesibilidad.
 *
 * axe no dice si una pagina es accesible: dice si tiene fallas que una maquina
 * puede ver —contraste insuficiente, un campo sin etiqueta, un orden de
 * encabezados roto—. Eso es util justamente porque son las que se cuelan sin
 * que nadie se de cuenta al cambiar un componente. Lo que no puede comprobar
 * —si el texto alternativo describe la foto, si el orden del tabulador tiene
 * sentido— sigue siendo trabajo de mirar la pagina.
 *
 * Se revisan las paginas publicas, que son las que usa cualquiera.
 */
const PAGINAS = [
  { ruta: '/', nombre: 'portada' },
  { ruta: '/programa', nombre: 'programa' },
  { ruta: '/novedades', nombre: 'novedades' },
  { ruta: '/eventos', nombre: 'eventos' },
  { ruta: '/galeria', nombre: 'galería' },
  { ruta: '/graduados', nombre: 'graduados' },
  { ruta: '/contacto', nombre: 'contacto' },
  { ruta: '/inscripcion', nombre: 'inscripción' },
  { ruta: '/ingreso', nombre: 'ingreso' },
];

for (const { ruta, nombre } of PAGINAS) {
  test(`${nombre} no tiene fallas de accesibilidad detectables`, async ({ page }) => {
    await page.goto(ruta);

    const resultado = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    expect(resultado.violations).toEqual([]);
  });

  test(`${nombre} no desborda en horizontal a 375 px`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto(ruta);

    const desborde = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );

    expect(desborde).toBe(false);
  });
}

test('cada pagina publica tiene un solo h1', async ({ page }) => {
  for (const { ruta } of PAGINAS) {
    await page.goto(ruta);
    await expect(page.locator('h1'), `${ruta} deberia tener un solo h1`).toHaveCount(1);
  }
});
