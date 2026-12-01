import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Rol } from '@prisma/client';
import type { Request } from 'express';
import { Roles } from '../../comun/decoradores/roles.decorator';
import { UsuarioActual } from '../../comun/decoradores/usuario-actual.decorator';
import type { UsuarioAutenticado } from '../../comun/tipos/usuario-autenticado';
import { CloudinaryService } from './cloudinary.service';
import { ActualizarMedioDto, CrearMedioDto, FiltroMediosDto } from './medios.dto';
import { MediosService } from './medios.service';

@ApiTags('Medios')
@ApiCookieAuth('acceso')
@Roles(Rol.ADMIN, Rol.EDITOR)
@Controller('medios')
export class MediosController {
  constructor(
    private readonly medios: MediosService,
    private readonly cloudinary: CloudinaryService,
  ) {}

  /**
   * Permiso para subir un archivo directo a Cloudinary.
   *
   * Responde `{ habilitada: false }` cuando Cloudinary no esta configurado, y
   * no un error: que no haya subida directa es una forma valida de operar
   * —asi entraron las fotos que el programa entrego en disco—, no una falla.
   * El panel dibuja entonces solo el formulario por URL.
   *
   * La firma vence en una hora, asi que se pide al abrir la pantalla y no al
   * arrancar el servidor.
   */
  @Get('subida')
  @ApiOperation({ summary: 'Datos firmados para subir un archivo a Cloudinary' })
  permisoDeSubida() {
    return this.cloudinary.firmar();
  }

  @Get()
  @ApiOperation({ summary: 'Biblioteca de imagenes y videos' })
  listar(@Query() filtro: FiltroMediosDto) {
    return this.medios.listar(filtro);
  }

  @Post()
  @ApiOperation({ summary: 'Registra un archivo ya alojado' })
  crear(
    @Body() dto: CrearMedioDto,
    @UsuarioActual() actor: UsuarioAutenticado,
    @Req() peticion: Request,
  ) {
    return this.medios.crear(dto, actor, peticion.ip);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Edita texto alternativo, creditos o etiquetas' })
  actualizar(
    @Param('id') id: string,
    @Body() dto: ActualizarMedioDto,
    @UsuarioActual() actor: UsuarioAutenticado,
  ) {
    return this.medios.actualizar(id, dto, actor);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Borra un archivo que no este en uso' })
  async eliminar(@Param('id') id: string, @UsuarioActual() actor: UsuarioAutenticado) {
    await this.medios.eliminar(id, actor);
  }
}
