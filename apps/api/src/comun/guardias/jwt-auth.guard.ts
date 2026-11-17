import { Injectable, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { CLAVE_PUBLICO } from '../decoradores/publico.decorator';

/**
 * Guardia global: toda la API exige sesion salvo lo marcado con @Publico().
 * Cerrado por defecto, abierto por excepcion.
 *
 * En las rutas publicas igual intenta resolver el usuario, sin exigirlo: asi
 * un endpoint abierto (registrarse a un evento, por ejemplo) puede reconocer
 * a quien ya tiene sesion sin pedirle los datos otra vez.
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  override async canActivate(contexto: ExecutionContext): Promise<boolean> {
    const esPublico = this.reflector.getAllAndOverride<boolean>(CLAVE_PUBLICO, [
      contexto.getHandler(),
      contexto.getClass(),
    ]);

    if (!esPublico) {
      return (await super.canActivate(contexto)) as boolean;
    }

    try {
      await super.canActivate(contexto);
    } catch {
      // Ruta publica: seguir sin usuario.
    }

    return true;
  }
}
