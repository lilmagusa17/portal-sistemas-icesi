import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Rol } from '@prisma/client';
import type { Request } from 'express';
import { Publico } from '../../comun/decoradores/publico.decorator';
import { Roles } from '../../comun/decoradores/roles.decorator';
import { UsuarioActual } from '../../comun/decoradores/usuario-actual.decorator';
import type { UsuarioAutenticado } from '../../comun/tipos/usuario-autenticado';
import {
  CambiarEstadoDto,
  FiltroContenidoDto,
  filtrosDeContenido,
} from '../base/contenido.controller';
import {
  ActualizarTrayectoriaDto,
  CrearTrayectoriaDto,
  FiltroTrayectoriasDto,
} from './trayectorias.dto';
import { TrayectoriasService } from './trayectorias.service';

@ApiTags('Trayectorias')
@Controller('trayectorias')
export class TrayectoriasController {
  constructor(private readonly trayectorias: TrayectoriasService) {}

  @Get()
  @Publico()
  @ApiOperation({ summary: 'Rutas certificables y trayectorias publicadas' })
  listar(@Query() filtro: FiltroTrayectoriasDto) {
    return this.trayectorias.listarPublicas(filtro, filtro.tipo);
  }

  @Get('admin')
  @Roles(Rol.ADMIN, Rol.EDITOR)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Listado del panel' })
  listarAdministracion(@Query() filtro: FiltroContenidoDto) {
    return this.trayectorias.listarAdmin(filtro, filtrosDeContenido(filtro));
  }

  // Va antes de `:slug` para que el parametro no se coma la ruta.
  @Get('admin/:id')
  @Roles(Rol.ADMIN, Rol.EDITOR)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Detalle para edicion' })
  obtenerParaEditar(@Param('id') id: string) {
    return this.trayectorias.obtenerPorId(id);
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
