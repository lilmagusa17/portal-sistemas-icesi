import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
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
import { ActualizarNovedadDto, CrearNovedadDto } from './novedades.dto';
import { NovedadesService } from './novedades.service';

@ApiTags('Novedades')
@Controller('novedades')
export class NovedadesController {
  constructor(private readonly novedades: NovedadesService) {}

  @Get()
  @Publico()
  @ApiOperation({ summary: 'Novedades publicadas del sitio publico' })
  listar(@Query() paginacion: PaginacionDto) {
    return this.novedades.listarPublicas(paginacion);
  }

  @Get('mias')
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Novedades visibles para el usuario autenticado (incluye internas)' })
  listarParaUsuario(
    @Query() paginacion: PaginacionDto,
    @UsuarioActual() usuario: UsuarioAutenticado,
  ) {
    return this.novedades.listarParaUsuario(paginacion, usuario);
  }

  // Antes de `:slug`, que es publico: Nest resuelve por orden de declaracion y
  // `mias/algo` entraria por el detalle publico, que no sirve las internas.
  @Get('mias/:slug')
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Detalle por slug para el usuario autenticado (incluye internas)' })
  obtenerParaUsuario(@Param('slug') slug: string, @UsuarioActual() usuario: UsuarioAutenticado) {
    return this.novedades.obtenerParaUsuarioPorSlug(slug, usuario);
  }

  @Get('admin')
  @Roles(Rol.ADMIN, Rol.EDITOR)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Listado del panel, incluye borradores y archivadas' })
  listarAdministracion(@Query() filtro: FiltroContenidoDto) {
    return this.novedades.listarAdmin(filtro, filtrosDeContenido(filtro));
  }

  @Get('admin/:id')
  @Roles(Rol.ADMIN, Rol.EDITOR)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Detalle para edicion' })
  obtenerParaEditar(@Param('id') id: string) {
    return this.novedades.obtenerPorId(id);
  }

  @Get(':slug')
  @Publico()
  @ApiOperation({ summary: 'Detalle publico por slug' })
  obtener(@Param('slug') slug: string) {
    return this.novedades.obtenerPublicaPorSlug(slug);
  }

  @Post()
  @Roles(Rol.ADMIN, Rol.EDITOR)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Crea una novedad en borrador' })
  crear(
    @Body() dto: CrearNovedadDto,
    @UsuarioActual() actor: UsuarioAutenticado,
    @Req() peticion: Request,
  ) {
    return this.novedades.crear(dto, actor, peticion.ip);
  }

  @Patch(':id')
  @Roles(Rol.ADMIN, Rol.EDITOR)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Edita una novedad' })
  actualizar(
    @Param('id') id: string,
    @Body() dto: ActualizarNovedadDto,
    @UsuarioActual() actor: UsuarioAutenticado,
    @Req() peticion: Request,
  ) {
    return this.novedades.actualizar(id, dto, actor, peticion.ip);
  }

  @Patch(':id/estado')
  @Roles(Rol.ADMIN, Rol.EDITOR)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Publica o archiva una novedad' })
  cambiarEstado(
    @Param('id') id: string,
    @Body() dto: CambiarEstadoDto,
    @UsuarioActual() actor: UsuarioAutenticado,
    @Req() peticion: Request,
  ) {
    return this.novedades.cambiarEstado(id, dto.estado, actor.id, peticion.ip);
  }
}
