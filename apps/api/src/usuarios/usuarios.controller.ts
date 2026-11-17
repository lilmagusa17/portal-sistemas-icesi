import {
  Body,
  Controller,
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
import { Roles } from '../comun/decoradores/roles.decorator';
import { UsuarioActual } from '../comun/decoradores/usuario-actual.decorator';
import type { UsuarioAutenticado } from '../comun/tipos/usuario-autenticado';
import { ActualizarUsuarioDto, FiltroUsuariosDto, InvitarUsuarioDto } from './dto/usuarios.dto';
import { UsuariosService } from './usuarios.service';

@ApiTags('Usuarios')
@ApiCookieAuth('acceso')
@Roles(Rol.ADMIN)
@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly usuarios: UsuariosService) {}

  @Get()
  @ApiOperation({ summary: 'Lista usuarios con filtros y paginacion' })
  listar(@Query() filtro: FiltroUsuariosDto) {
    return this.usuarios.listar(filtro);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalle de un usuario' })
  obtener(@Param('id') id: string) {
    return this.usuarios.obtener(id);
  }

  @Post('invitaciones')
  @ApiOperation({ summary: 'Crea una cuenta y envia la invitacion por correo' })
  invitar(
    @Body() dto: InvitarUsuarioDto,
    @UsuarioActual() actor: UsuarioAutenticado,
    @Req() peticion: Request,
  ) {
    return this.usuarios.invitar(dto, actor.id, peticion.ip);
  }

  @Post(':id/invitaciones')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reenvia la invitacion de una cuenta sin activar' })
  async reenviar(@Param('id') id: string, @UsuarioActual() actor: UsuarioAutenticado) {
    await this.usuarios.reenviarInvitacion(id, actor.id);
    return { mensaje: 'Invitacion reenviada' };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Cambia rol, estado o datos de un usuario' })
  actualizar(
    @Param('id') id: string,
    @Body() dto: ActualizarUsuarioDto,
    @UsuarioActual() actor: UsuarioAutenticado,
    @Req() peticion: Request,
  ) {
    return this.usuarios.actualizar(id, dto, actor.id, peticion.ip);
  }

  @Patch(':id/suspension')
  @ApiOperation({ summary: 'Suspende la cuenta (no la borra)' })
  suspender(
    @Param('id') id: string,
    @UsuarioActual() actor: UsuarioAutenticado,
    @Req() peticion: Request,
  ) {
    return this.usuarios.suspender(id, actor.id, peticion.ip);
  }
}
