import { expect, type Page } from '@playwright/test';

/** Correo distinto en cada corrida: la base no se limpia entre pruebas. */
export function correoDePrueba(prefijo: string): string {
  return `${prefijo}+${Date.now()}@prueba.local`;
}

/**
 * Entra como administrador por el formulario, no por la API.
 *
 * Es mas lento que poner la cookie a mano, y es a proposito: el ingreso es uno
 * de los flujos que hay que probar, y usarlo aqui lo recorre en cada prueba.
 */
export async function ingresarComoAdmin(pagina: Page): Promise<void> {
  const email = process.env['SEED_ADMIN_EMAIL'] ?? 'admin@icesi.edu.co';
  const password = process.env['SEED_ADMIN_PASSWORD'];

  if (!password) {
    throw new Error(
      'Falta SEED_ADMIN_PASSWORD: sale de apps/api/.env, el mismo archivo que usa el seed.',
    );
  }

  await pagina.goto('/ingreso');
  await pagina.getByLabel('Correo').fill(email);
  await pagina.getByLabel('Contraseña').fill(password);
  await pagina.getByRole('button', { name: 'Entrar' }).click();

  await expect(pagina).toHaveURL(/\/admin/);
}
