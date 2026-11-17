import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Rol } from '@prisma/client';
import type { Request } from 'express';
import { Publico } from '../../comun/decoradores/publico.decorator';
import { Roles } from '../../comun/decoradores/roles.decorator';
import { UsuarioActual } from '../../comun/decoradores/usuario-actual.decorator';
import { construirRespuestaPaginada, PaginacionDto } from '../../comun/dto/paginacion.dto';
import type { UsuarioAutenticado } from '../../comun/tipos/usuario-autenticado';
import {
  CambiarEstadoDto,
  FiltroContenidoDto,
  filtrosDeContenido,
} from '../base/contenido.controller';
import { ActualizarEventoDto, CrearEventoDto, RegistrarseEventoDto } from './eventos.dto';
import { EventosService } from './eventos.service';

@ApiTags('Eventos')
@Controller('eventos')
export class EventosController {
  constructor(private readonly eventos: EventosService) {}

  @Get()
  @Publico()
  @ApiOperation({ summary: 'Proximos eventos publicados' })
  listar(@Query() paginacion: PaginacionDto) {
    return this.eventos.listarProximos(paginacion);
  }

  @Get('pasados')
  @Publico()
  @ApiOperation({ summary: 'Eventos ya realizados' })
  listarPasados(@Query() paginacion: PaginacionDto) {
    return this.eventos.listarPasados(paginacion);
  }

  @Get('admin')
  @Roles(Rol.ADMIN, Rol.EDITOR)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Listado del panel, incluye borradores' })
  listarAdministracion(@Query() filtro: FiltroContenidoDto) {
    return this.eventos.listarAdmin(filtro, filtrosDeContenido(filtro));
  }

  @Get('admin/:id')
  @Roles(Rol.ADMIN, Rol.EDITOR)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Detalle para edicion' })
  obtenerParaEditar(@Param('id') id: string) {
    return this.eventos.obtenerPorId(id);
  }

  @Get('admin/:id/registros')
  @Roles(Rol.ADMIN, Rol.EDITOR)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Personas registradas a un evento' })
  async listarRegistros(@Param('id') id: string, @Query() paginacion: PaginacionDto) {
    const [datos, total] = await this.eventos.listarRegistros(id, paginacion);
    return construirRespuestaPaginada(datos, total, paginacion);
  }

  @Get('mis-registros')
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Eventos a los que se registro quien esta en sesion' })
  misRegistros(@UsuarioActual() usuario: UsuarioAutenticado) {
    return this.eventos.misRegistros(usuario);
  }

  @Get(':slug')
  @Publico()
  @ApiOperation({ summary: 'Detalle publico por slug' })
  obtener(@Param('slug') slug: string) {
    return this.eventos.obtenerPublicoPorSlug(slug);
  }

  @Post(':slug/registros')
  @Publico()
  @ApiOperation({ summary: 'Registra a una persona en el evento' })
  registrarse(
    @Param('slug') slug: string,
    @Body() dto: RegistrarseEventoDto,
    @Req() peticion: Request,
  ) {
    const usuario = peticion.user as UsuarioAutenticado | undefined;
    return this.eventos.registrarse(slug, dto, usuario);
  }

  @Post()
  @Roles(Rol.ADMIN, Rol.EDITOR)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Crea un evento en borrador' })
  crear(
    @Body() dto: CrearEventoDto,
    @UsuarioActual() actor: UsuarioAutenticado,
    @Req() peticion: Request,
  ) {
    return this.eventos.crear(dto, actor, peticion.ip);
  }

  @Patch(':id')
  @Roles(Rol.ADMIN, Rol.EDITOR)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Edita un evento' })
  actualizar(
    @Param('id') id: string,
    @Body() dto: ActualizarEventoDto,
    @UsuarioActual() actor: UsuarioAutenticado,
    @Req() peticion: Request,
  ) {
    return this.eventos.actualizar(id, dto, actor, peticion.ip);
  }

  @Patch(':id/estado')
  @Roles(Rol.ADMIN, Rol.EDITOR)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Publica o archiva un evento' })
  cambiarEstado(
    @Param('id') id: string,
    @Body() dto: CambiarEstadoDto,
    @UsuarioActual() actor: UsuarioAutenticado,
    @Req() peticion: Request,
  ) {
    return this.eventos.cambiarEstado(id, dto.estado, actor.id, peticion.ip);
  }
}
