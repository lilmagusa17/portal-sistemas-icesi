import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EstadoInscripcion } from '@prisma/client';
import {
  IsBoolean,
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { PaginacionDto } from '../../comun/dto/paginacion.dto';

export class CrearInscripcionDto {
  @ApiProperty({
    description: 'Respuestas del cuestionario, con el id de cada campo como clave',
    type: 'object',
    additionalProperties: true,
  })
  @IsObject()
  respuestas!: Record<string, unknown>;

  @ApiProperty({
    description: 'Autorizacion de tratamiento de datos personales (Ley 1581 de 2012)',
  })
  @IsBoolean()
  autorizaDatos!: boolean;

  @ApiPropertyOptional({
    description: 'De donde llego la persona (campana, evento, referido)',
    example: 'open-house',
  })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  canal?: string;
}

export class PublicarFormularioDto {
  @ApiProperty({ example: 'Cuestionario de inscripción' })
  @IsString()
  @MinLength(3)
  @MaxLength(160)
  titulo!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(400)
  descripcion?: string;

  @ApiProperty({
    description: 'Pasos y campos del cuestionario. Se valida con el esquema del modulo.',
    type: 'object',
    additionalProperties: true,
  })
  @IsObject()
  esquema!: Record<string, unknown>;
}

export class FiltroInscripcionesDto extends PaginacionDto {
  @ApiPropertyOptional({ enum: EstadoInscripcion })
  @IsOptional()
  @IsEnum(EstadoInscripcion)
  estado?: EstadoInscripcion;

  @ApiPropertyOptional({ example: '2027-1' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  convocatoria?: string;
}

export class CambiarEstadoInscripcionDto {
  @ApiProperty({ enum: EstadoInscripcion })
  @IsEnum(EstadoInscripcion)
  estado!: EstadoInscripcion;

  @ApiPropertyOptional({ description: 'Notas del equipo de admisiones; no las ve el aspirante' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notasInternas?: string;
}
