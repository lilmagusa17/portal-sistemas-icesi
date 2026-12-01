import { expect, test } from '@playwright/test';
import { ingresarComoAdmin } from './ayudas';

/**
 * Publicar una novedad, de punta a punta.
 *
 * Empieza en el panel y termina en el sitio publico, que es donde se nota si
 * algo quedo a medias: guardar, cambiar el estado e invalidar la cache del
 * listado son tres pasos distintos y los tres tienen que ocurrir para que una
 * novedad aparezca.
 *
 * Al final se archiva lo creado. Las pruebas corren contra la base de
 * desarrollo y dejar una novedad de prueba publicada seria ensuciar el sitio
 * de quien esta trabajando.
 */
test('el administrador crea una novedad, la publica y aparece en el sitio', async ({ page }) => {
  const titulo = `Novedad de prueba ${Date.now()}`;

  await ingresarComoAdmin(page);

  await page.goto('/admin/novedades/nueva');
  await page.getByLabel('Título').fill(titulo);
  await page
    .getByLabel('Resumen')
    .fill('Novedad creada por la prueba automatizada de extremo a extremo.');

  // El cuerpo se arma con bloques: se agrega un parrafo y se escribe dentro.
  await page.getByRole('button', { name: 'Párrafo', exact: true }).click();
  await page.getByLabel('Párrafo').fill('Texto de prueba del cuerpo de la novedad.');

  await page.getByRole('button', { name: 'Crear novedad' }).click();

  // Al guardar, el panel lleva a la ficha de la novedad recien creada. El
  // "no nueva" del patron importa: sin el, la URL del propio formulario ya
  // casa y la prueba seguiria sin haber esperado a que se guardara nada.
  await expect(page).toHaveURL(/\/admin\/novedades\/(?!nueva$)[a-z0-9]+$/);
  const ficha = page.url();

  // Nace como borrador: todavia no esta en el sitio.
  await page.goto('/novedades');
  await expect(page.getByText(titulo)).toHaveCount(0);

  await page.goto(ficha);
  await page.getByRole('button', { name: 'Publicar' }).click();
  await expect(page.getByRole('button', { name: 'Despublicar' })).toBeVisible();

  await page.goto('/novedades');
  await expect(page.getByRole('link', { name: new RegExp(titulo) }).first()).toBeVisible();

  // Dejar el sitio como estaba.
  await page.goto(ficha);
  await page.getByRole('button', { name: 'Archivar' }).click();
  await expect(page.getByRole('button', { name: 'Recuperar' })).toBeVisible();

  await page.goto('/novedades');
  await expect(page.getByText(titulo)).toHaveCount(0);
});
