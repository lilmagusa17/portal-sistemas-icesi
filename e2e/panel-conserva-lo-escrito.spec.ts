import { expect, test } from '@playwright/test';
import { ingresarComoAdmin } from './ayudas';

/**
 * Un guardado que falla no borra lo que la persona acababa de escribir.
 *
 * React reinicia el formulario en cuanto la accion de servidor termina, tambien
 * cuando devolvio errores: los campos sin controlar vuelven a su valor inicial
 * y quien administra se queda con la alerta "No pudimos guardar" sobre un
 * formulario vacio. Estas pruebas fijan el arreglo —la accion devuelve lo
 * enviado y los campos se remontan con ello— porque es un defecto que no se ve
 * en una prueba unitaria: hace falta el navegador y el viaje completo al
 * servidor.
 *
 * Los dos errores son de verdad, no forzados: un slug y un correo que ya
 * existen en la base sembrada. La API responde con conflicto, no se guarda
 * nada y las pruebas no dejan basura que limpiar.
 */
/**
 * El formulario de una pagina, con el editor de bloques al lado.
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

  // Un segundo intento tampoco lo pierde: la `key` de los campos tiene que
  // cambiar en cada intento, no solo en el primero.
  //
  // Se corrige el texto antes de reintentar, y se espera la respuesta de la
  // accion. Con los mismos valores no se probaria nada: la alerta del primer
  // fallo ya esta en pantalla y los campos ya traen ese texto, asi que las
  // comprobaciones pasarian antes de que el segundo intento terminara, incluso
  // si vaciara los campos.
  const corregido = `${titulo} (corregido)`;
  await page.getByLabel('Título', { exact: true }).fill(corregido);

  // El boton es el marcador de que el intento termino: se deshabilita mientras
  // la accion viaja y vuelve a habilitarse en el mismo pintado que trae el
  // estado nuevo, el que reinicia el formulario. Esperar solo la respuesta no
  // bastaria: cuando llega, React todavia no ha vuelto a pintar.
  const guardar = page.getByRole('button', { name: /Crear página|Guardando/ });

  const segundoIntento = page.waitForResponse(
    (respuesta) =>
      respuesta.request().method() === 'POST' && respuesta.url().includes('/admin/paginas/nueva'),
  );
  await guardar.click();
  await segundoIntento;
  await expect(guardar).toBeEnabled();

  await expect(page.getByText('No pudimos guardar')).toBeVisible();
  await expect(page.getByLabel('Título', { exact: true })).toHaveValue(corregido);
  await expect(page.getByLabel('Resumen')).toHaveValue(resumen);
  await expect(page.getByLabel('Párrafo')).toHaveValue(cuerpo);
});

/**
 * La invitacion a una persona, en Personas.
 *
 * Es el otro extremo del panel: un formulario sin valores de origen, donde todo
 * lo que hay en los campos lo acaba de escribir quien administra. El correo del
 * administrador sembrado ya tiene cuenta, asi que la API responde con conflicto
 * y no se crea nadie.
 */
test('la invitacion conserva lo escrito cuando la cuenta ya existe', async ({ page }) => {
  const email = process.env['SEED_ADMIN_EMAIL'] ?? 'admin@icesi.edu.co';
  const nombre = 'Nombre escrito en la invitación';
  const apellido = 'Apellido que no se debe perder';

  await ingresarComoAdmin(page);

  await page.goto('/admin/usuarios');

  // La pantalla tiene un "Rol" por cada persona del listado, asi que las
  // busquedas van dentro del formulario de invitacion, no en la pagina.
  const invitacion = page.locator('form', {
    has: page.getByRole('button', { name: 'Enviar invitación' }),
  });

  await invitacion.getByLabel('Nombre', { exact: true }).fill(nombre);
  await invitacion.getByLabel('Apellido').fill(apellido);
  await invitacion.getByLabel('Correo').fill(email);
  await invitacion.getByLabel('Rol').selectOption('ADMIN');

  await page.getByRole('button', { name: 'Enviar invitación' }).click();

  await expect(invitacion.getByText('No pudimos guardar')).toBeVisible();
  await expect(invitacion.getByLabel('Nombre', { exact: true })).toHaveValue(nombre);
  await expect(invitacion.getByLabel('Apellido')).toHaveValue(apellido);
  await expect(invitacion.getByLabel('Correo')).toHaveValue(email);
  // El rol tambien: es un `select` sin controlar y se reiniciaba igual.
  await expect(invitacion.getByLabel('Rol')).toHaveValue('ADMIN');
});

/**
 * Los ajustes del sitio, que se validan antes de llamar a la API.
 *
 * Es el unico formulario del panel que comprueba algo por si mismo: un correo
 * mal escrito en los avisos de registro no llega a la API, y ese es el camino
 * por el que mas veces se va a volver con la lista a medio escribir. Nada se
 * guarda, porque la accion devuelve el error antes de escribir ninguna clave de
 * configuracion.
 */
test('los ajustes conservan lo escrito cuando un correo de avisos esta mal', async ({ page }) => {
  const telefono = '+57 602 555 0000';
  const avisos = 'director@icesi.edu.co\nesto-no-es-un-correo';

  await ingresarComoAdmin(page);
  await page.goto('/admin/ajustes');

  const direccionOriginal = await page.getByLabel('Dirección').inputValue();

  await page.getByLabel('Teléfono').fill(telefono);
  await page.getByLabel('Registros a eventos').fill(avisos);
  await page.getByRole('button', { name: 'Guardar ajustes' }).click();

  await expect(page.getByText('Esto no parece un correo')).toBeVisible();

  await expect(page.getByLabel('Registros a eventos')).toHaveValue(avisos);
  await expect(page.getByLabel('Teléfono')).toHaveValue(telefono);
  // Y los campos que no se tocaron siguen con lo que habia guardado.
  await expect(page.getByLabel('Dirección')).toHaveValue(direccionOriginal);
});
