import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class PaginacionDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  pagina: number = 1;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 })
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(100)
  limite: number = 20;

  @ApiPropertyOptional({ description: 'Texto a buscar en titulo o nombre' })
  @IsOptional()
  @IsString()
  buscar?: string;

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  orden: 'asc' | 'desc' = 'desc';
}

export class MetaPaginacionDto {
  @ApiProperty() total!: number;
  @ApiProperty() pagina!: number;
  @ApiProperty() limite!: number;
  @ApiProperty() paginas!: number;
}

export class RespuestaPaginada<T> {
  datos!: T[];
  meta!: MetaPaginacionDto;
}

export function construirRespuestaPaginada<T>(
  datos: T[],
  total: number,
  { pagina, limite }: { pagina: number; limite: number },
): RespuestaPaginada<T> {
  return {
    datos,
    meta: {
      total,
      pagina,
      limite,
      paginas: Math.max(1, Math.ceil(total / limite)),
    },
  };
}
