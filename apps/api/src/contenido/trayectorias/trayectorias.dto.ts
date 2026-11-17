import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { TipoTrayectoria } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';

export class CrearTrayectoriaDto {
  @ApiProperty({ example: 'Ruta en Ciencia de Datos' })
  @IsString()
  @MinLength(3)
  @MaxLength(160)
  nombre!: string;

  @ApiPropertyOptional({ enum: TipoTrayectoria, default: TipoTrayectoria.RUTA_CERTIFICABLE })
  @IsOptional()
  @IsEnum(TipoTrayectoria)
  tipo?: TipoTrayectoria;

  @ApiProperty()
  @IsString()
  @MinLength(10)
  @MaxLength(800)
  descripcion!: string;

  @ApiPropertyOptional({ example: 'Certificacion con empresa aliada' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  certificacion?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  iconoId?: string;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  orden?: number;
}

export class ActualizarTrayectoriaDto extends PartialType(CrearTrayectoriaDto) {}
