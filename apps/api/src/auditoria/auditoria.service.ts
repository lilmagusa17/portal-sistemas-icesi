import { Injectable, Logger } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export type EntradaAuditoria = {
  actorId?: string | null;
  accion: string;
  entidad: string;
  entidadId?: string | null;
  cambios?: Prisma.InputJsonValue;
  ip?: string | null;
};

/**
 * Registro de acciones del panel administrativo.
 *
 * Nunca lanza: una falla al auditar no debe tumbar la operacion del usuario,
 * pero si queda en el log del servidor.
 */
@Injectable()
export class AuditoriaService {
  private readonly logger = new Logger(AuditoriaService.name);

  constructor(private readonly prisma: PrismaService) {}

  async registrar(entrada: EntradaAuditoria): Promise<void> {
    try {
      await this.prisma.registroAuditoria.create({
        data: {
          actorId: entrada.actorId ?? null,
          accion: entrada.accion,
          entidad: entrada.entidad,
          entidadId: entrada.entidadId ?? null,
          cambios: entrada.cambios,
          ip: entrada.ip ?? null,
        },
      });
    } catch (error) {
      this.logger.error(
        `No se pudo auditar ${entrada.accion} sobre ${entrada.entidad}`,
        error as Error,
      );
    }
  }
}
