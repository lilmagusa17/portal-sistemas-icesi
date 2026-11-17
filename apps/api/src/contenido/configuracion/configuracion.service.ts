import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { AuditoriaService } from '../../auditoria/auditoria.service';
import type { UsuarioAutenticado } from '../../comun/tipos/usuario-autenticado';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * Ajustes del sitio en pares clave/valor: datos de contacto, redes, cifras del
 * programa. Son los textos que se repiten en varias paginas y que el programa
 * debe poder cambiar sin tocar codigo.
 */
@Injectable()
export class ConfiguracionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditoria: AuditoriaService,
  ) {}

  async listar() {
    const filas = await this.prisma.configuracion.findMany({ orderBy: { clave: 'asc' } });
    return Object.fromEntries(filas.map((fila) => [fila.clave, fila.valor]));
  }

  async obtener(clave: string) {
    const fila = await this.prisma.configuracion.findUnique({ where: { clave } });
    if (!fila) throw new NotFoundException(`No existe la clave de configuracion "${clave}"`);
    return fila.valor;
  }

  async guardar(
    clave: string,
    valor: Prisma.InputJsonValue,
    actor: UsuarioAutenticado,
    descripcion?: string,
  ) {
    const anterior = await this.prisma.configuracion.findUnique({ where: { clave } });

    const fila = await this.prisma.configuracion.upsert({
      where: { clave },
      update: { valor, ...(descripcion ? { descripcion } : {}) },
      create: { clave, valor, descripcion: descripcion ?? null },
    });

    await this.auditoria.registrar({
      actorId: actor.id,
      accion: 'configuracion.guardar',
      entidad: 'Configuracion',
      entidadId: fila.id,
      cambios: {
        clave,
        antes: (anterior?.valor ?? null) as Prisma.InputJsonValue,
        despues: valor,
      },
    });

    return fila;
  }
}
