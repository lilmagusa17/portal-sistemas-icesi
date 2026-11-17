import { SetMetadata } from '@nestjs/common';

export const CLAVE_PUBLICO = 'esPublico';

/**
 * Marca un endpoint como accesible sin token.
 *
 * El guardia JWT es global: todo exige sesion salvo lo que lleve este decorador.
 * Asi, olvidar protegerlo deja el endpoint cerrado, no abierto.
 */
export const Publico = () => SetMetadata(CLAVE_PUBLICO, true);
