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
import { ActualizarMedioDto, CrearMedioDto, FiltroMediosDto } from './medios.dto';
import { MediosService } from './medios.service';

@ApiTags('Medios')
@ApiCookieAuth('acceso')
@Roles(Rol.ADMIN, Rol.EDITOR)
@Controller('medios')
export class MediosController {
  constructor(private readonly medios: MediosService) {}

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
