import { expect, test } from '@playwright/test';
import { correoDePrueba } from './ayudas';

/**
 * Inscripcion desde el sitio publico, sin cuenta.
 *
 * Es el flujo que mas piezas junta: el cuestionario que define el panel, los
 * pasos del formulario, la autorizacion de datos y el acuse por correo. Y es
 * el unico que puede recorrer alguien que llega de la calle.
 */
test('alguien sin cuenta se inscribe y recibe la confirmacion', async ({ page }) => {
  await page.goto('/inscripcion');

  await expect(page.getByRole('heading', { name: 'Inscríbete al programa' })).toBeVisible();

  // Paso 1: datos personales.
  await page.getByLabel('Nombres').fill('Valentina');
  await page.getByLabel('Apellidos').fill('Prueba Automática');
  await page.getByLabel('Correo electrónico').fill(correoDePrueba('inscripcion'));
  await page.getByLabel('Teléfono').fill('3001234567');
  await page.getByLabel('Ciudad').fill('Cali');
  await page.getByRole('button', { name: 'Siguiente' }).click();

  // Paso 2: formacion.
  await page.getByLabel('Colegio').fill('Colegio de Prueba');
  await page.getByLabel('Año de grado').fill('2026');
  await page.getByLabel('Qué te interesa del programa').selectOption('Inteligencia artificial');
  await page.getByRole('button', { name: 'Siguiente' }).click();

  // Paso 3: autorizacion de tratamiento de datos (Ley 1581 de 2012).
  await expect(page.getByText('Paso 3 de 3')).toBeVisible();
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Enviar mi inscripción' }).click();

  await expect(page).toHaveURL(/\/inscripcion\/listo/);
  await expect(page.getByRole('heading', { name: /Recibimos tu inscripción/i })).toBeVisible();
});

test('el cuestionario no deja pasar un paso incompleto', async ({ page }) => {
  await page.goto('/inscripcion');

  await page.getByRole('button', { name: 'Siguiente' }).click();

  // Sigue en el primer paso: la validacion es del navegador, pero la prueba
  // es que no se puede avanzar sin los datos obligatorios.
  await expect(page.getByLabel('Nombres')).toBeVisible();
});
