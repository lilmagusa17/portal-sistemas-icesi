import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuditoriaModule } from './auditoria/auditoria.module';
import { AuthModule } from './auth/auth.module';
import { JwtAuthGuard } from './comun/guardias/jwt-auth.guard';
import { OrigenGuard } from './comun/guardias/origen.guard';
import { RolesGuard } from './comun/guardias/roles.guard';
import { validarEntorno } from './config/env.validation';
import { ContenidoModule } from './contenido/contenido.module';
import { CorreoModule } from './correo/correo.module';
import { HealthModule } from './health/health.module';
import { InscripcionesModule } from './inscripciones/inscripciones.module';
import { PrismaModule } from './prisma/prisma.module';
import { UsuariosModule } from './usuarios/usuarios.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validate: validarEntorno,
    }),
    ThrottlerModule.forRoot([
      { name: 'corto', ttl: 60_000, limit: 120 },
      { name: 'largo', ttl: 3_600_000, limit: 1_000 },
    ]),
    PrismaModule,
    AuditoriaModule,
    CorreoModule,
    AuthModule,
    UsuariosModule,
    ContenidoModule,
    InscripcionesModule,
    HealthModule,
  ],
  providers: [
    // El orden importa: primero el limite de peticiones, luego de donde viene
    // la peticion, despues la sesion y al final los roles, que necesitan el
    // usuario ya resuelto.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: OrigenGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
