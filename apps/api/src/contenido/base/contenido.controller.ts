import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EstadoContenido, Visibilidad } from '@prisma/client';
import { IsEnum, IsOptional } from 'class-validator';
import { PaginacionDto } from '../../comun/dto/paginacion.dto';

/** Filtros comunes a los listados del panel administrativo. */
export class FiltroContenidoDto extends PaginacionDto {
  @ApiPropertyOptional({ enum: EstadoContenido })
  @IsOptional()
  @IsEnum(EstadoContenido)
  estado?: EstadoContenido;

  @ApiPropertyOptional({ enum: Visibilidad })
  @IsOptional()
  @IsEnum(Visibilidad)
  visibilidad?: Visibilidad;
}

export class CambiarEstadoDto {
  @ApiProperty({ enum: EstadoContenido })
  @IsEnum(EstadoContenido)
  estado!: EstadoContenido;
}

/** Arma el `where` con los filtros que vengan definidos. */
export function filtrosDeContenido(filtro: FiltroContenidoDto): Record<string, unknown> {
  return {
    ...(filtro.estado ? { estado: filtro.estado } : {}),
    ...(filtro.visibilidad ? { visibilidad: filtro.visibilidad } : {}),
  };
}
