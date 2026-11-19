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
import { ApiBody, ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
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
import { ActualizarGaleriaDto, AgregarItemDto, CrearGaleriaDto } from './galerias.dto';
import { GaleriasService } from './galerias.service';

@ApiTags('Galerias')
@Controller('galerias')
export class GaleriasController {
  constructor(private readonly galerias: GaleriasService) {}

  @Get()
  @Publico()
  @ApiOperation({ summary: 'Galerias publicadas con su primera imagen' })
  listar(@Query() paginacion: PaginacionDto) {
    return this.galerias.listarPublicas(paginacion);
  }

  @Get('admin')
  @Roles(Rol.ADMIN, Rol.EDITOR)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Listado del panel' })
  listarAdministracion(@Query() filtro: FiltroContenidoDto) {
    // Solo la cuenta de archivos: el listado del panel no necesita cada item y
    // traerlos multiplicaria la consulta por el tamano de cada galeria.
    return this.galerias.listarAdmin(filtro, filtrosDeContenido(filtro), {
      _count: { select: { items: true } },
    });
  }

  @Get('admin/:id')
  @Roles(Rol.ADMIN, Rol.EDITOR)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Detalle con todos sus elementos' })
  obtenerParaEditar(@Param('id') id: string) {
    return this.galerias.obtenerParaEditar(id);
  }

  @Get(':slug')
  @Publico()
  @ApiOperation({ summary: 'Galeria publicada por slug' })
  obtener(@Param('slug') slug: string) {
    return this.galerias.obtenerPublicaPorSlug(slug);
  }

  @Post()
  @Roles(Rol.ADMIN, Rol.EDITOR)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Crea una galeria en borrador' })
  crear(
    @Body() dto: CrearGaleriaDto,
    @UsuarioActual() actor: UsuarioAutenticado,
    @Req() peticion: Request,
  ) {
    return this.galerias.crear(dto, actor, peticion.ip);
  }

  @Patch(':id')
  @Roles(Rol.ADMIN, Rol.EDITOR)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Edita una galeria' })
  actualizar(
    @Param('id') id: string,
    @Body() dto: ActualizarGaleriaDto,
    @UsuarioActual() actor: UsuarioAutenticado,
    @Req() peticion: Request,
  ) {
    return this.galerias.actualizar(id, dto, actor, peticion.ip);
  }

  @Patch(':id/estado')
  @Roles(Rol.ADMIN, Rol.EDITOR)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Publica o archiva una galeria' })
  cambiarEstado(
    @Param('id') id: string,
    @Body() dto: CambiarEstadoDto,
    @UsuarioActual() actor: UsuarioAutenticado,
    @Req() peticion: Request,
  ) {
    return this.galerias.cambiarEstado(id, dto.estado, actor.id, peticion.ip);
  }

  @Post(':id/items')
  @Roles(Rol.ADMIN, Rol.EDITOR)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Agrega un archivo a la galeria' })
  agregarItem(
    @Param('id') id: string,
    @Body() dto: AgregarItemDto,
    @UsuarioActual() actor: UsuarioAutenticado,
  ) {
    return this.galerias.agregarItem(id, dto, actor);
  }

  @Delete(':id/items/:itemId')
  @Roles(Rol.ADMIN, Rol.EDITOR)
  @ApiCookieAuth('acceso')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Quita un archivo de la galeria' })
  async quitarItem(
    @Param('id') id: string,
    @Param('itemId') itemId: string,
    @UsuarioActual() actor: UsuarioAutenticado,
  ) {
    await this.galerias.quitarItem(id, itemId, actor);
  }

  @Patch(':id/items/orden')
  @Roles(Rol.ADMIN, Rol.EDITOR)
  @ApiCookieAuth('acceso')
  @ApiBody({
    schema: { type: 'object', properties: { ids: { type: 'array', items: { type: 'string' } } } },
  })
  @ApiOperation({ summary: 'Reordena los elementos de la galeria' })
  reordenar(
    @Param('id') id: string,
    @Body('ids') ids: string[],
    @UsuarioActual() actor: UsuarioAutenticado,
  ) {
    return this.galerias.reordenar(id, ids, actor);
  }
}
