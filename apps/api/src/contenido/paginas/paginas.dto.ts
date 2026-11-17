import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsArray, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class CrearPaginaDto {
  @ApiProperty({ example: 'Plan de estudios' })
  @IsString()
  @MinLength(3)
  @MaxLength(160)
  titulo!: string;

  @ApiPropertyOptional({
    description: 'Slug manual. Si se omite, se deriva del titulo.',
    example: 'plan-de-estudios',
  })
  @IsOptional()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'El slug solo admite minusculas, numeros y guiones',
  })
  @MaxLength(80)
  slug?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(400)
  resumen?: string;

  @ApiPropertyOptional({ description: 'Bloques de contenido de la pagina', type: [Object] })
  @IsOptional()
  @IsArray()
  bloques?: unknown[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(70)
  seoTitulo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(160)
  seoDescripcion?: string;
}

export class ActualizarPaginaDto extends PartialType(CrearPaginaDto) {}
