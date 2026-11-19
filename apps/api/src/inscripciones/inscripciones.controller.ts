import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Rol } from '@prisma/client';
import type { Request } from 'express';
import { Publico } from '../comun/decoradores/publico.decorator';
import { Roles } from '../comun/decoradores/roles.decorator';
import { UsuarioActual } from '../comun/decoradores/usuario-actual.decorator';
import type { UsuarioAutenticado } from '../comun/tipos/usuario-autenticado';
import {
  CambiarEstadoInscripcionDto,
  CrearInscripcionDto,
  FiltroInscripcionesDto,
  PublicarFormularioDto,
} from './dto/inscripciones.dto';
import { InscripcionesService } from './inscripciones.service';

/**
 * Enviar el cuestionario es gratis y anonimo, asi que es un blanco comodo para
 * llenar la bandeja de admisiones. Tres por minuto alcanzan de sobra para una
 * persona corrigiendo un campo y frenan el envio automatizado.
 */
const LIMITE_ENVIO = { corto: { limit: 3, ttl: 60_000 } };

@ApiTags('Inscripciones')
@Controller('inscripciones')
export class InscripcionesController {
  constructor(private readonly inscripciones: InscripcionesService) {}

  @Get('formulario')
  @Publico()
  @ApiOperation({ summary: 'Cuestionario publicado y estado de la convocatoria' })
  formulario() {
    return this.inscripciones.formularioActivo();
  }

  @Post()
  @Publico()
  @Throttle(LIMITE_ENVIO)
  @ApiOperation({ summary: 'Envia una inscripcion' })
  crear(@Body() dto: CrearInscripcionDto, @Req() peticion: Request) {
    // La ruta es publica, pero si hay sesion la inscripcion queda ligada a la
    // cuenta: asi el aspirante puede seguirla desde su portal.
    const usuario = peticion.user as UsuarioAutenticado | undefined;
    return this.inscripciones.crear(dto, usuario, peticion.ip);
  }

  @Get('mias')
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Inscripciones de quien esta en sesion' })
  mias(@UsuarioActual() usuario: UsuarioAutenticado) {
    return this.inscripciones.mias(usuario);
  }

  @Get('admin')
  @Roles(Rol.ADMIN)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Listado de inscripciones para admisiones' })
  listarAdministracion(@Query() filtro: FiltroInscripcionesDto) {
    return this.inscripciones.listarAdmin(filtro);
  }

  // `admin/formulario` y `admin/resumen` van antes de `admin/:id`: Nest resuelve
  // por orden de declaracion y si no, el parametro se las tragaria.
  @Get('admin/resumen')
  @Roles(Rol.ADMIN)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Conteo de inscripciones por estado' })
  resumen(@Query('convocatoria') convocatoria?: string) {
    return this.inscripciones.resumen(convocatoria);
  }

  @Get('admin/formulario')
  @Roles(Rol.ADMIN)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Cuestionario vigente para el editor del panel' })
  formularioParaEditar() {
    return this.inscripciones.formularioParaEditar();
  }

  @Post('formulario')
  @Roles(Rol.ADMIN)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Publica una version nueva del cuestionario' })
  publicarFormulario(
    @Body() dto: PublicarFormularioDto,
    @UsuarioActual() actor: UsuarioAutenticado,
    @Req() peticion: Request,
  ) {
    return this.inscripciones.publicarFormulario(dto, actor, peticion.ip);
  }

  @Get('admin/:id')
  @Roles(Rol.ADMIN)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Detalle de una inscripcion' })
  obtener(@Param('id') id: string) {
    return this.inscripciones.obtener(id);
  }

  @Patch('admin/:id/estado')
  @Roles(Rol.ADMIN)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Cambia el estado y las notas internas' })
  cambiarEstado(
    @Param('id') id: string,
    @Body() dto: CambiarEstadoInscripcionDto,
    @UsuarioActual() actor: UsuarioAutenticado,
    @Req() peticion: Request,
  ) {
    return this.inscripciones.cambiarEstado(id, dto, actor, peticion.ip);
  }
}
