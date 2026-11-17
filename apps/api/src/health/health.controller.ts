import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Publico } from '../comun/decoradores/publico.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { RespuestaSaludDto } from './health.dto';

@ApiTags('Salud')
@Publico()
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'Estado de la API y de la base de datos' })
  @ApiOkResponse({ type: RespuestaSaludDto })
  async obtener(): Promise<RespuestaSaludDto> {
    const baseViva = await this.prisma.estaViva();

    return {
      estado: 'ok',
      baseDeDatos: baseViva ? 'conectada' : 'sin conexion',
      version: process.env.npm_package_version ?? '0.1.0',
      marcaDeTiempo: new Date().toISOString(),
    };
  }
}
