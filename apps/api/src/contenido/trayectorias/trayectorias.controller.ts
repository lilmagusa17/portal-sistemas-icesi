import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Rol, TipoTrayectoria } from '@prisma/client';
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
import { ActualizarTrayectoriaDto, CrearTrayectoriaDto } from './trayectorias.dto';
import { TrayectoriasService } from './trayectorias.service';

@ApiTags('Trayectorias')
@Controller('trayectorias')
export class TrayectoriasController {
  constructor(private readonly trayectorias: TrayectoriasService) {}

  @Get()
  @Publico()
  @ApiQuery({ name: 'tipo', required: false, enum: TipoTrayectoria })
  @ApiOperation({ summary: 'Rutas certificables y trayectorias publicadas' })
  listar(@Query() paginacion: PaginacionDto, @Query('tipo') tipo?: TipoTrayectoria) {
    return this.trayectorias.listarPublicas(paginacion, tipo);
  }

  @Get('admin')
  @Roles(Rol.ADMIN, Rol.EDITOR)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Listado del panel' })
  listarAdministracion(@Query() filtro: FiltroContenidoDto) {
    return this.trayectorias.listarAdmin(filtro, filtrosDeContenido(filtro));
  }

  @Get(':slug')
  @Publico()
  @ApiOperation({ summary: 'Detalle publico por slug' })
  obtener(@Param('slug') slug: string) {
    return this.trayectorias.obtenerPublicadoPorSlug(slug);
  }

  @Post()
  @Roles(Rol.ADMIN, Rol.EDITOR)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Crea una trayectoria en borrador' })
  crear(
    @Body() dto: CrearTrayectoriaDto,
    @UsuarioActual() actor: UsuarioAutenticado,
    @Req() peticion: Request,
  ) {
    return this.trayectorias.crear(dto, actor, peticion.ip);
  }

  @Patch(':id')
  @Roles(Rol.ADMIN, Rol.EDITOR)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Edita una trayectoria' })
  actualizar(
    @Param('id') id: string,
    @Body() dto: ActualizarTrayectoriaDto,
    @UsuarioActual() actor: UsuarioAutenticado,
    @Req() peticion: Request,
  ) {
    return this.trayectorias.actualizar(id, dto, actor, peticion.ip);
  }

  @Patch(':id/estado')
  @Roles(Rol.ADMIN, Rol.EDITOR)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Publica o archiva una trayectoria' })
  cambiarEstado(
    @Param('id') id: string,
    @Body() dto: CambiarEstadoDto,
    @UsuarioActual() actor: UsuarioAutenticado,
    @Req() peticion: Request,
  ) {
    return this.trayectorias.cambiarEstado(id, dto.estado, actor.id, peticion.ip);
  }
}
