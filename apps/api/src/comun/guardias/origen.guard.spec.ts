import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Entorno } from '../../config/env.validation';
import { OrigenGuard } from './origen.guard';

const WEB = 'https://sistemas.icesi.edu.co';

function contexto(metodo: string, origen?: string): ExecutionContext {
  const peticion = {
    method: metodo,
    headers: origen ? { origin: origen } : {},
    protocol: 'https',
    get: (cabecera: string) => (cabecera === 'host' ? 'api.sistemas.icesi.edu.co' : undefined),
  };

  return {
    switchToHttp: () => ({ getRequest: () => peticion }),
  } as unknown as ExecutionContext;
}

function guardia(): OrigenGuard {
  const config = { get: () => WEB } as unknown as ConfigService<Entorno, true>;
  return new OrigenGuard(config);
}

describe('OrigenGuard', () => {
  it('deja pasar lo que no cambia nada, venga de donde venga', () => {
    expect(guardia().canActivate(contexto('GET', 'https://sitio-malo.example'))).toBe(true);
  });

  it('deja pasar una mutacion desde la web del programa', () => {
    expect(guardia().canActivate(contexto('POST', WEB))).toBe(true);
  });

  it('rechaza una mutacion desde otro sitio', () => {
    expect(() => guardia().canActivate(contexto('POST', 'https://sitio-malo.example'))).toThrow(
      ForbiddenException,
    );
  });

  // Sin cabecera `Origin` no hay navegador detras, y sin navegador no hay
  // cookie ajena que aprovechar: es curl, la prueba de humo o un script.
  it('deja pasar una mutacion sin cabecera de origen', () => {
    expect(guardia().canActivate(contexto('DELETE'))).toBe(true);
  });

  // De aqui salen las peticiones del "Try it out" de Swagger.
  it('acepta el propio origen de la API', () => {
    expect(guardia().canActivate(contexto('PUT', 'https://api.sistemas.icesi.edu.co'))).toBe(true);
  });

  it('rechaza un origen que solo se le parece al permitido', () => {
    expect(() =>
      guardia().canActivate(contexto('POST', 'https://sistemas.icesi.edu.co.sitio-malo.example')),
    ).toThrow(ForbiddenException);
  });
});
