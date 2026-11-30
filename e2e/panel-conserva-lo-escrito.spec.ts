import { expect, test } from '@playwright/test';
import { ingresarComoAdmin } from './ayudas';

/**
 * Un guardado que falla no borra lo que la persona acababa de escribir.
 *
 * React reinicia el formulario en cuanto la accion de servidor termina, tambien
 * cuando devolvio errores: los campos sin controlar vuelven a su valor inicial
 * y quien administra se queda con la alerta "No pudimos guardar" sobre un
 * formulario vacio. Esta prueba fija el arreglo —la accion devuelve lo enviado
 * y los campos se remontan con ello— porque es un defecto que no se ve en una
 * prueba unitaria: hace falta el navegador y el viaje completo al servidor.
 *
 * El error es de verdad, no forzado: el slug `programa` ya existe en la base
 * sembrada, asi que la API responde con conflicto y no se guarda nada. Por eso
 * la prueba no deja basura que limpiar.
 *
 * Se revisa tambien el bloque del cuerpo, que ya se conservaba antes del
 * arreglo: el editor de bloques guarda el texto en su propio estado y
 * remontarlo lo borraria. Es el limite que la solucion no debe cruzar.
 */
test('el panel conserva lo escrito cuando el guardado falla', async ({ page }) => {
  const titulo = `Página de prueba ${Date.now()}`;
  const resumen = 'Resumen escrito justo antes del error, que no se debe perder.';
  const cuerpo = 'Texto del cuerpo que tampoco se debe perder.';
  const seo = 'Título para buscadores de la página de prueba';

  await ingresarComoAdmin(page);

  await page.goto('/admin/paginas/nueva');
  await page.getByLabel('Título', { exact: true }).fill(titulo);
  await page.getByLabel('Dirección (slug)').fill('programa');
  await page.getByLabel('Resumen').fill(resumen);
  await page.getByLabel('Título para buscadores').fill(seo);

  await page.getByRole('button', { name: 'Párrafo', exact: true }).click();
  await page.getByLabel('Párrafo').fill(cuerpo);

  await page.getByRole('button', { name: 'Crear página' }).click();

  // La API rechaza el slug repetido, asi que la pantalla no navega: sigue en el
  // formulario, con la alerta arriba.
  await expect(page.getByText('No pudimos guardar')).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/paginas\/nueva$/);

  await expect(page.getByLabel('Título', { exact: true })).toHaveValue(titulo);
  await expect(page.getByLabel('Dirección (slug)')).toHaveValue('programa');
  await expect(page.getByLabel('Resumen')).toHaveValue(resumen);
  await expect(page.getByLabel('Título para buscadores')).toHaveValue(seo);
  await expect(page.getByLabel('Párrafo')).toHaveValue(cuerpo);

  // Un segundo intento igual de fallido tampoco lo pierde: la `key` de los
  // campos tiene que cambiar en cada intento, no solo en el primero.
  await page.getByRole('button', { name: 'Crear página' }).click();
  await expect(page.getByText('No pudimos guardar')).toBeVisible();
  await expect(page.getByLabel('Título', { exact: true })).toHaveValue(titulo);
  await expect(page.getByLabel('Resumen')).toHaveValue(resumen);
});
