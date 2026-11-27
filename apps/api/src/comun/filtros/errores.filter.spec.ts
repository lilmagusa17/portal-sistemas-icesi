import { BadRequestException, HttpException, type ArgumentsHost } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as Sentry from '@sentry/nestjs';
import { ErroresFiltro } from './errores.filter';

// Los export del SDK no se pueden espiar: son getters de solo lectura.
jest.mock('@sentry/nestjs', () => ({ captureException: jest.fn() }));

/**
 * El filtro delega en el de Nest, asi que la prueba intercepta esa llamada: lo
 * que importa es con que excepcion la hace y si ademas la reporta.
 */
function filtroEspiado() {
  const filtro = new ErroresFiltro(undefined as never);
  const base = jest
    .spyOn(Object.getPrototypeOf(Object.getPrototypeOf(filtro)) as ErroresFiltro, 'catch')
    .mockImplementation(() => undefined);
  const reporte = Sentry.captureException as jest.Mock;
  reporte.mockClear();

  const atrapar = (excepcion: unknown): unknown => {
    filtro.catch(excepcion, {} as ArgumentsHost);
    return base.mock.calls.at(-1)?.[0];
  };

  return { atrapar, reporte };
}

const deP = (codigo: string) =>
  new Prisma.PrismaClientKnownRequestError('falla', { code: codigo, clientVersion: '6' });

describe('ErroresFiltro', () => {
  afterEach(() => jest.restoreAllMocks());

  describe('traduccion de errores de Prisma', () => {
    const casos: [string, number][] = [
      ['P2002', 409],
      ['P2003', 400],
      ['P2025', 404],
    ];

    it.each(casos)('traduce %s a %i', (codigo, estado) => {
      const traducida = filtroEspiado().atrapar(deP(codigo));

      expect(traducida).toBeInstanceOf(HttpException);
      expect((traducida as HttpException).getStatus()).toBe(estado);
    });

    // Un codigo que no sea culpa de la peticion tiene que seguir siendo un 500:
    // es la senal de que algo del servidor esta mal y hay que mirarlo.
    it('deja pasar sin traducir lo que no reconoce', () => {
      expect(filtroEspiado().atrapar(deP('P1001'))).toBeInstanceOf(
        Prisma.PrismaClientKnownRequestError,
      );
    });
  });

  describe('reporte de errores', () => {
    it('reporta lo que no es una excepcion HTTP', () => {
      const { atrapar, reporte } = filtroEspiado();
      const falla = new Error('se rompio algo');

      atrapar(falla);

      expect(reporte).toHaveBeenCalledWith(falla);
    });

    // Un 400 es el sistema funcionando. Reportarlo llenaria el tablero de
    // errores con peticiones mal armadas y taparia las fallas de verdad.
    it('no reporta lo que es culpa de la peticion', () => {
      const { atrapar, reporte } = filtroEspiado();

      atrapar(new BadRequestException('falta el titulo'));
      atrapar(deP('P2003'));

      expect(reporte).not.toHaveBeenCalled();
    });

    // Se reporta la excepcion original y no la traducida: la traza de Prisma
    // dice en que consulta se rompio, el 500 generico no dice nada.
    it('reporta el error original cuando Prisma falla por algo nuestro', () => {
      const { atrapar, reporte } = filtroEspiado();
      const falla = deP('P1001');

      atrapar(falla);

      expect(reporte).toHaveBeenCalledWith(falla);
    });
  });
});
