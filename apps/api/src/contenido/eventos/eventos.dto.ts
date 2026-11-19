import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Modalidad, Visibilidad } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDate,
  IsEmail,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class CrearEventoDto {
  @ApiProperty()
  @IsString()
  @MinLength(3)
  @MaxLength(160)
  titulo!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(400)
  resumen?: string;

  @ApiPropertyOptional({ description: 'Descripcion enriquecida en formato TipTap' })
  @IsOptional()
  @IsObject()
  descripcion?: Record<string, unknown>;

  @ApiProperty({ example: '2027-02-18T15:00:00.000Z' })
  @Type(() => Date)
  @IsDate()
  inicioEn!: Date;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  finEn?: Date;

  @ApiPropertyOptional({ example: 'Auditorio Varela, Universidad Icesi' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  lugar?: string;

  @ApiPropertyOptional({ enum: Modalidad, default: Modalidad.PRESENCIAL })
  @IsOptional()
  @IsEnum(Modalidad)
  modalidad?: Modalidad;

  @ApiPropertyOptional({ minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  cupo?: number;

  @ApiPropertyOptional()
  @IsOptional()
  // Cadena vacia = quitar el enlace. Sin esto `@IsUrl` la rechazaria y desde el
  // panel no habria forma de borrar un enlace ya guardado.
  @ValidateIf((dto: CrearEventoDto) => dto.enlaceExterno !== '')
  @IsUrl()
  @MaxLength(400)
  enlaceExterno?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  portadaId?: string;

  @ApiPropertyOptional({ enum: Visibilidad, default: Visibilidad.PUBLICA })
  @IsOptional()
  @IsEnum(Visibilidad)
  visibilidad?: Visibilidad;
}

export class ActualizarEventoDto extends PartialType(CrearEventoDto) {}

export class RegistrarseEventoDto {
  @ApiPropertyOptional({ description: 'Nombre de quien se registra sin tener cuenta' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  nombre?: string;

  @ApiPropertyOptional({ description: 'Correo de quien se registra sin tener cuenta' })
  @IsOptional()
  @IsEmail()
  @MaxLength(180)
  email?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(20)
  telefono?: string;

  @ApiPropertyOptional({
    description:
      'Autorizacion de tratamiento de datos personales (Ley 1581 de 2012). ' +
      'Obligatoria para quien se registra sin cuenta.',
  })
  @IsOptional()
  @IsBoolean()
  autorizaDatos?: boolean;
}
