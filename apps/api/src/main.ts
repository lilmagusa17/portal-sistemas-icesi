// Primero que todo: el SDK de errores instrumenta los modulos de Node al
// cargarse, asi que tiene que correr antes de cualquier otro import nuestro.
import './instrumentacion';
import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpAdapterHost, NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { ErroresFiltro } from './comun/filtros/errores.filter';
import type { Entorno } from './config/env.validation';

const PREFIJO_API = 'api/v1';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  const config = app.get(ConfigService<Entorno, true>);

  app.setGlobalPrefix(PREFIJO_API);
  app.use(helmet());
  app.use(cookieParser());
  app.enableCors({
    origin: config.get('WEB_ORIGIN', { infer: true }),
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new ErroresFiltro(app.get(HttpAdapterHost).httpAdapter));
  app.enableShutdownHooks();

  const documento = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('API Plataforma Ingenieria de Sistemas')
      .setDescription('Contenido, eventos, inscripciones y usuarios del programa')
      .setVersion('0.1.0')
      .addCookieAuth('acceso')
      .build(),
  );
  SwaggerModule.setup('docs', app, documento);

  const puerto = config.get('PORT', { infer: true });
  await app.listen(puerto);

  const logger = new Logger('Bootstrap');
  logger.log(`API escuchando en http://localhost:${puerto}/${PREFIJO_API}`);
  logger.log(`Documentacion en http://localhost:${puerto}/docs`);
}

void bootstrap();
