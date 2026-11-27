import {
  BadRequestException,
  Catch,
  ConflictException,
  HttpException,
  NotFoundException,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { Prisma } from '@prisma/client';
import * as Sentry from '@sentry/nestjs';

/**
 * Unico filtro global de la API. Hace dos cosas.
 *
 * **Traduce los errores conocidos de Prisma a respuestas HTTP.** Sin esto, un
 * dato mal armado por quien llama sale como 500: el panel muestra "Internal
 * server error" sin decir que corregir y el registro del servidor queda con una
 * traza de error nuestro por algo que no lo es.
 *
 * **Reporta a Sentry lo que si es nuestro.** Solo lo que termina en 5xx. Un 400
 * o un 403 son el sistema funcionando; mandarlos convertiria el tablero de
 * errores en un registro de accesos y taparia las fallas de verdad.
 *
 * Es un solo filtro y no dos a proposito: Nest elige un filtro por excepcion,
 * asi que con un filtro general y otro para Prisma el orden de registro
 * decidiria cual gana. Aqui el orden esta escrito.
 */
@Catch()
export class ErroresFiltro extends BaseExceptionFilter implements ExceptionFilter {
  catch(excepcion: unknown, host: ArgumentsHost): void {
    const traducida = this.traducir(excepcion);

    if (this.esNuestra(traducida)) Sentry.captureException(excepcion);

    super.catch(traducida, host);
  }

  /** Un 5xx, o algo que ni siquiera llego como excepcion HTTP. */
  private esNuestra(excepcion: unknown): boolean {
    return !(excepcion instanceof HttpException) || excepcion.getStatus() >= 500;
  }

  private traducir(excepcion: unknown): unknown {
    if (!(excepcion instanceof Prisma.PrismaClientKnownRequestError)) return excepcion;

    switch (excepcion.code) {
      // Unico violado: ya existe una fila con ese valor.
      case 'P2002':
        return new ConflictException('Ya existe un registro con ese valor');

      // Llave foranea violada: se nombro algo que no existe.
      case 'P2003':
        return new BadRequestException('Alguno de los datos relacionados no existe');

      // La fila que se iba a cambiar o borrar ya no esta.
      case 'P2025':
        return new NotFoundException('El registro no existe');

      // Cualquier otro codigo significa que algo del lado del servidor no esta
      // como deberia, y eso queremos verlo como 500 y en Sentry.
      default:
        return excepcion;
    }
  }
}
