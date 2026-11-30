import * as Sentry from '@sentry/nestjs';

/**
 * Arranque del reporte de errores.
 *
 * Se importa en la primera linea de `main.ts` y no dentro de un modulo: el SDK
 * instrumenta los modulos de Node (http, pg) al cargarse, asi que tiene que
 * correr antes que cualquier otro `import` nuestro. Por lo mismo lee el entorno
 * a mano con `loadEnvFile`: `ConfigModule` todavia no existe en este punto.
 *
 * Sin `SENTRY_DSN` no se inicializa nada. En desarrollo no hay nada que
 * reportar y no queremos que las pruebas ni la maquina de nadie manden errores
 * a un proyecto de produccion.
 */
/*
  Sin `.env` no pasa nada: en CI y en produccion las variables llegan por el
  entorno y el archivo no existe. `loadEnvFile` revienta si no lo encuentra
  —el `?.` solo cubre que la funcion no exista, no que falte el archivo—, y
  eso tumbaba el arranque de la API en CI.
*/
try {
  process.loadEnvFile?.();
} catch {
  // No hay archivo que leer.
}

const dsn = process.env['SENTRY_DSN'];

if (dsn) {
  Sentry.init({
    dsn,
    environment: process.env['NODE_ENV'] ?? 'development',

    // Una parte de las peticiones alcanza para ver tiempos sin pagar por
    // guardar la traza de cada visita. El programa no tiene ese trafico.
    tracesSampleRate: 0.1,

    /*
      El cuerpo de una peticion lleva datos de personas: nombres, correos,
      telefonos y hasta el documento en una inscripcion. Nada de eso necesita
      salir del servidor para arreglar un error, asi que se recorta antes de
      enviar. Se hace aqui y no con una opcion del SDK porque el nombre de esa
      opcion ha cambiado entre versiones mayores; recortar el evento no.
    */
    beforeSend(evento) {
      if (evento.request) {
        delete evento.request.data;
        delete evento.request.cookies;
        delete evento.request.headers;
        delete evento.request.query_string;
      }
      delete evento.user;
      return evento;
    },
  });
}

export const reporteActivo = Boolean(dsn);
