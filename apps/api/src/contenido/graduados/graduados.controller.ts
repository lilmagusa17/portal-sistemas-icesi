import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Rol } from '@prisma/client';
import type { Request } from 'express';
import { Publico } from '../../comun/decoradores/publico.decorator';
import { Roles } from '../../comun/decoradores/roles.decorator';
import { UsuarioActual } from '../../comun/decoradores/usuario-actual.decorator';
import { PaginacionDto } from '../../comun/dto/paginacion.dto';
import type { UsuarioAutenticado } from '../../comun/tipos/usuario-autenticado';
import {
  CambiarEstadoDto,
  FiltroContenidoDto,
  filtrosDeContenido,
} from '../base/contenido.controller';
import { ActualizarGraduadoDto, CrearGraduadoDto } from './graduados.dto';
import { GraduadosService } from './graduados.service';

@ApiTags('Graduados')
@Controller('graduados')
export class GraduadosController {
  constructor(private readonly graduados: GraduadosService) {}

  @Get()
  @Publico()
  @ApiQuery({ name: 'destacados', required: false, type: Boolean })
  @ApiOperation({ summary: 'Graduados publicados' })
  listar(@Query() paginacion: PaginacionDto, @Query('destacados') destacados?: string) {
    return this.graduados.listarPublicos(paginacion, destacados === 'true');
  }

  @Get('admin')
  @Roles(Rol.ADMIN, Rol.EDITOR)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Listado del panel' })
  listarAdministracion(@Query() filtro: FiltroContenidoDto) {
    return this.graduados.listarAdmin(filtro, filtrosDeContenido(filtro));
  }

  @Get('admin/:id')
  @Roles(Rol.ADMIN, Rol.EDITOR)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Detalle para edicion' })
  obtenerParaEditar(@Param('id') id: string) {
    return this.graduados.obtenerPorId(id);
  }

  @Post()
  @Roles(Rol.ADMIN, Rol.EDITOR)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Agrega un graduado' })
  crear(
    @Body() dto: CrearGraduadoDto,
    @UsuarioActual() actor: UsuarioAutenticado,
    @Req() peticion: Request,
  ) {
    return this.graduados.crear(dto, actor, peticion.ip);
  }

  @Patch(':id')
  @Roles(Rol.ADMIN, Rol.EDITOR)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Edita un graduado' })
  actualizar(
    @Param('id') id: string,
    @Body() dto: ActualizarGraduadoDto,
    @UsuarioActual() actor: UsuarioAutenticado,
    @Req() peticion: Request,
  ) {
    return this.graduados.actualizar(id, dto, actor, peticion.ip);
  }

  @Patch(':id/estado')
  @Roles(Rol.ADMIN, Rol.EDITOR)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Publica o archiva un graduado' })
  cambiarEstado(
    @Param('id') id: string,
    @Body() dto: CambiarEstadoDto,
    @UsuarioActual() actor: UsuarioAutenticado,
    @Req() peticion: Request,
  ) {
    return this.graduados.cambiarEstado(id, dto.estado, actor.id, peticion.ip);
  }
}
