import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Visibilidad } from '@prisma/client';
import { IsEnum, IsObject, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CrearNovedadDto {
  @ApiProperty()
  @IsString()
  @MinLength(3)
  @MaxLength(160)
  titulo!: string;

  @ApiProperty({ description: 'Resumen que se muestra en los listados' })
  @IsString()
  @MinLength(10)
  @MaxLength(400)
  resumen!: string;

  @ApiPropertyOptional({ description: 'Contenido enriquecido en formato TipTap' })
  @IsOptional()
  @IsObject()
  cuerpo?: Record<string, unknown>;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  portadaId?: string;

  @ApiPropertyOptional({ enum: Visibilidad, default: Visibilidad.PUBLICA })
  @IsOptional()
  @IsEnum(Visibilidad)
  visibilidad?: Visibilidad;
}

export class ActualizarNovedadDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(160)
  titulo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(10)
  @MaxLength(400)
  resumen?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  cuerpo?: Record<string, unknown>;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  portadaId?: string;

  @ApiPropertyOptional({ enum: Visibilidad })
  @IsOptional()
  @IsEnum(Visibilidad)
  visibilidad?: Visibilidad;
}
