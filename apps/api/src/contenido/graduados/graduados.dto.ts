import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { PaginacionDto } from '../../comun/dto/paginacion.dto';

/**
 * Filtro del listado publico.
 *
 * El `ValidationPipe` global corre con `forbidNonWhitelisted`, asi que una
 * propiedad que no este declarada en el DTO hace fallar la peticion con 400.
 * Por eso `destacados` tiene que vivir aqui y no solo como `@Query('destacados')`
 * en el controlador.
 */
export class FiltroGraduadosDto extends PaginacionDto {
  @ApiPropertyOptional({ description: 'Solo los perfiles marcados como destacados' })
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  destacados?: boolean;
}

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
  // Cadena vacia = quitar el enlace; ver la misma nota en eventos.dto.ts.
  @ValidateIf((dto: CrearGraduadoDto) => dto.enlacePerfil !== '')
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
