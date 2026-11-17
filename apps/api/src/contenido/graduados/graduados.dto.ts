import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CrearGraduadoDto {
  @ApiProperty()
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  nombre!: string;

  @ApiProperty({ example: 'Ingeniero de software' })
  @IsString()
  @MaxLength(120)
  cargo!: string;

  @ApiProperty({ example: 'Microsoft' })
  @IsString()
  @MaxLength(120)
  empresa!: string;

  @ApiPropertyOptional({ example: 'Estados Unidos' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  pais?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  fotoId?: string;

  @ApiPropertyOptional({ description: 'Perfil publico, por ejemplo LinkedIn' })
  @IsOptional()
  @IsUrl()
  @MaxLength(400)
  enlacePerfil?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(600)
  testimonio?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  destacado?: boolean;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  orden?: number;
}

export class ActualizarGraduadoDto extends PartialType(CrearGraduadoDto) {}
