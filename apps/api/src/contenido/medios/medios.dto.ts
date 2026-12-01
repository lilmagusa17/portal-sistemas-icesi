import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TipoMedio } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { PaginacionDto } from '../../comun/dto/paginacion.dto';

export class CrearMedioDto {
  @ApiProperty({ description: 'URL del archivo ya alojado' })
  @IsUrl()
  @MaxLength(600)
  url!: string;

  @ApiProperty({ enum: TipoMedio })
  @IsEnum(TipoMedio)
  tipo!: TipoMedio;

  @ApiProperty({
    description: 'Texto alternativo. Obligatorio: ninguna imagen entra sin descripcion.',
  })
  @IsString()
  @MinLength(3)
  @MaxLength(300)
  alt!: string;

  @ApiPropertyOptional({ description: 'Creditos de la fotografia o el video' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  credito?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  publicId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  ancho?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  alto?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  duracionSegundos?: number;

  @ApiPropertyOptional({ description: 'Peso del archivo, como lo reporta Cloudinary' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  bytes?: number;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];
}

export class ActualizarMedioDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(300)
  alt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  credito?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];
}

export class FiltroMediosDto extends PaginacionDto {
  @ApiPropertyOptional({ enum: TipoMedio })
  @IsOptional()
  @IsEnum(TipoMedio)
  tipo?: TipoMedio;
}
