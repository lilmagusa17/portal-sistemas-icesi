import { ApiProperty } from '@nestjs/swagger';

export class RespuestaSaludDto {
  @ApiProperty({ example: 'ok' })
  estado!: string;

  @ApiProperty({ example: 'conectada', enum: ['conectada', 'sin conexion'] })
  baseDeDatos!: string;

  @ApiProperty({ example: '0.1.0' })
  version!: string;

  @ApiProperty({ example: '2026-11-16T15:00:00.000Z' })
  marcaDeTiempo!: string;
}
