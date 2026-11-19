import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Rol } from '@prisma/client';
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

/** Reglas de contrasena: longitud util antes que simbolos obligatorios. */
const MINIMO_CONTRASENA = 10;

export class RegistroDto {
  @ApiProperty({ example: 'aspirante@correo.com' })
  @IsEmail({}, { message: 'Escribe un correo válido' })
  @MaxLength(180)
  email!: string;

  @ApiProperty({ minLength: MINIMO_CONTRASENA })
  @IsString()
  @MinLength(MINIMO_CONTRASENA, {
    message: `La contraseña debe tener al menos ${MINIMO_CONTRASENA} caracteres`,
  })
  @MaxLength(128)
  password!: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  nombre!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  apellido?: string;

  @ApiPropertyOptional({ example: '3001234567' })
  @IsOptional()
  @Matches(/^[0-9+\s()-]{7,20}$/, { message: 'Escribe un teléfono válido' })
  telefono?: string;

  @ApiProperty({
    description: 'Autorizacion de tratamiento de datos personales (Ley 1581 de 2012)',
  })
  @IsBoolean()
  autorizaDatos!: boolean;
}

export class IngresoDto {
  @ApiProperty()
  @IsEmail()
  email!: string;

  @ApiProperty()
  @IsString()
  @MaxLength(128)
  password!: string;
}

export class SolicitarRecuperacionDto {
  @ApiProperty()
  @IsEmail()
  email!: string;
}

export class RestablecerDto {
  @ApiProperty()
  @IsString()
  @MaxLength(200)
  token!: string;

  @ApiProperty({ minLength: MINIMO_CONTRASENA })
  @IsString()
  @MinLength(MINIMO_CONTRASENA)
  @MaxLength(128)
  password!: string;
}

export class VerificarEmailDto {
  @ApiProperty()
  @IsString()
  @MaxLength(200)
  token!: string;
}

export class CambiarPasswordDto {
  @ApiProperty()
  @IsString()
  @MaxLength(128)
  passwordActual!: string;

  @ApiProperty({ minLength: MINIMO_CONTRASENA })
  @IsString()
  @MinLength(MINIMO_CONTRASENA)
  @MaxLength(128)
  passwordNueva!: string;
}

export class PerfilDto {
  @ApiProperty() id!: string;
  @ApiProperty() email!: string;
  @ApiProperty() nombre!: string;
  @ApiPropertyOptional() apellido?: string | null;
  @ApiProperty({ enum: Rol }) @IsEnum(Rol) rol!: Rol;
  @ApiProperty() emailVerificado!: boolean;
}

/**
 * Lo que una persona puede cambiar de su propia cuenta.
 *
 * No incluye correo ni rol: el correo esta verificado y atado a las sesiones, y
 * el rol lo asigna quien administra. Son dos cosas distintas de "editar mi
 * perfil" y por eso no viven en este DTO.
 */
export class ActualizarPerfilDto {
  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  nombre!: string;

  @ApiPropertyOptional({ description: 'Cadena vacía lo borra.' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  apellido?: string;
}

export class MensajeDto {
  @ApiProperty() mensaje!: string;
}

export { MINIMO_CONTRASENA };
