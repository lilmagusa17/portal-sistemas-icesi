import { expect, test } from '@playwright/test';
import { correoDePrueba, ingresarComoAdmin } from './ayudas';

/**
 * Quien entra, a donde llega.
 *
 * El permiso se decide en tres lugares: el middleware mira si hay cookie, la
 * pagina comprueba el rol contra la API y la API vuelve a comprobarlo. Esta
 * prueba recorre los tres desde afuera, que es la unica forma de ver que no se
 * contradicen.
 */
test.describe('ingreso por rol', () => {
  test('sin sesion, el panel manda al formulario de ingreso', async ({ page }) => {
    await page.goto('/admin');

    await expect(page).toHaveURL(/\/ingreso\?siguiente=%2Fadmin/);
    await expect(page.getByRole('heading', { name: 'Ingresa a tu cuenta' })).toBeVisible();
  });

  test('el administrador entra al panel', async ({ page }) => {
    await ingresarComoAdmin(page);

    await expect(page.getByRole('heading', { name: /^Hola,/ })).toBeVisible();
    // Ajustes es solo de administrador: si se ve, el rol llego completo.
    await page.goto('/admin/ajustes');
    await expect(page.getByRole('heading', { name: 'Ajustes del sitio' })).toBeVisible();
  });

  test('una cuenta nueva es aspirante y va a su portal, no al panel', async ({ page }) => {
    const correo = correoDePrueba('aspirante');

    await page.goto('/registro');
    await page.getByLabel('Nombre', { exact: true }).fill('Ana');
    await page.getByLabel('Apellido', { exact: true }).fill('Prueba');
    await page.getByLabel('Correo').fill(correo);
    await page.getByLabel('Contraseña').fill('ClaveDePrueba2026');
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: 'Crear mi cuenta' }).click();

    await expect(page).toHaveURL(/\/aspirante/);

    // El registro publico nunca da permisos de panel, tenga o no sesion valida.
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/aspirante/);
  });
});
