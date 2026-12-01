import {
  ForbiddenException,
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import type { Entorno } from '../../config/env.validation';

/** Metodos que no cambian nada: pueden venir de donde sea. */
const METODOS_SEGUROS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Segunda cerradura contra el CSRF.
 *
 * La primera son las cookies: van con `SameSite=Lax`, asi que el navegador no
 * las manda en una peticion que cambia algo y viene de otro sitio. Con eso ya
 * no hay forma de que una pagina ajena haga una mutacion en nombre de quien
 * tiene sesion abierta.
 *
 * Esto es lo que queda si esa primera cerradura falla: un navegador viejo que
 * no entienda `SameSite`, o el dia que alguien afloje la cookie sin medir lo
 * que implica. La regla es simple: si la peticion dice de donde viene y no
 * viene de la web del programa, no pasa.
 *
 * Sin cabecera `Origin` se deja pasar a proposito: asi llegan `curl`, las
 * pruebas de humo y cualquier cliente que no sea un navegador, que tampoco son
 * el escenario del CSRF —ahi no hay cookie de nadie que aprovechar—. Y se
 * acepta el propio origen de la API, que es de donde sale el "Try it out" de
 * Swagger.
 */
@Injectable()
export class OrigenGuard implements CanActivate {
  constructor(private readonly config: ConfigService<Entorno, true>) {}

  canActivate(contexto: ExecutionContext): boolean {
    const peticion = contexto.switchToHttp().getRequest<Request>();

    if (METODOS_SEGUROS.has(peticion.method)) return true;

    const origen = peticion.headers.origin;
    if (!origen) return true;

    const permitidos = [
      this.config.get('WEB_ORIGIN', { infer: true }),
      this.origenPropio(peticion),
    ];
    if (permitidos.includes(origen)) return true;

    throw new ForbiddenException('Origen no permitido');
  }

  /** `https://api.ejemplo.com`, tal como lo vio la peticion. */
  private origenPropio(peticion: Request): string {
    return `${peticion.protocol}://${peticion.get('host') ?? ''}`;
  }
}
