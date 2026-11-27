import { defineConfig, devices } from '@playwright/test';
import { existsSync } from 'node:fs';
import path from 'node:path';

/**
 * Pruebas de extremo a extremo sobre la aplicacion compilada.
 *
 * Levanta la API y la web de verdad, contra la base de desarrollo ya sembrada,
 * y recorre tres flujos con un navegador: inscribirse, publicar una novedad e
 * ingresar segun el rol. No reemplazan a las pruebas unitarias ni a la prueba
 * de humo de la API: responden otra pregunta, la de si las piezas armadas
 * siguen funcionando juntas.
 *
 * Se compila en `.next-e2e` y se sirve en puertos propios para no pisar lo que
 * `pnpm dev` tenga corriendo en 3000 y 3001.
 */

const PUERTO_WEB = 3010;
const PUERTO_API = 3011;
const WEB = `http://localhost:${PUERTO_WEB}`;
const API = `http://localhost:${PUERTO_API}/api/v1`;

/*
  La contrasena del administrador sale de `apps/api/.env`, el mismo archivo que
  usa el seed. Asi no hay una segunda copia de un secreto en el repositorio ni
  hay que exportarla a mano antes de correr las pruebas. En CI no existe el
  archivo y los valores llegan por variables de entorno.
*/
const ENTORNO_API = path.join(__dirname, 'apps/api/.env');
if (existsSync(ENTORNO_API)) process.loadEnvFile(ENTORNO_API);

const COMUNES = {
  WEB_ORIGIN: WEB,
  API_URL: API,
  NEXT_PUBLIC_API_URL: API,
  NEXT_PUBLIC_SITE_URL: WEB,
  NEXT_DIST_DIR: '.next-e2e',
};

export default defineConfig({
  testDir: './e2e',
  // Una base de datos compartida: dos pruebas publicando a la vez se estorban.
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : [['list']],
  use: {
    baseURL: WEB,
    locale: 'es-CO',
    timezoneId: 'America/Bogota',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'pnpm build && pnpm start',
      cwd: path.join(__dirname, 'apps/api'),
      url: `${API}/health`,
      /*
        `NODE_ENV` explicito en los dos servidores: Playwright corre con
        `test`, que Next rechaza al compilar y que en la API activaria las
        exigencias de produccion —HTTPS y cookies seguras— contra una base
        local que no las tiene.
      */
      env: { ...COMUNES, NODE_ENV: 'development', PORT: String(PUERTO_API) },
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
      stdout: 'pipe',
    },
    {
      command: `pnpm exec next build && pnpm exec next start --port ${PUERTO_WEB}`,
      cwd: path.join(__dirname, 'apps/web'),
      url: WEB,
      env: { ...COMUNES, NODE_ENV: 'production' },
      reuseExistingServer: !process.env.CI,
      timeout: 300_000,
      stdout: 'pipe',
    },
  ],
});
