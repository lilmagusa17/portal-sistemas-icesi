import { Body, Controller, Get, Param, Put } from '@nestjs/common';
import { ApiBody, ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Rol, type Prisma } from '@prisma/client';
import { Publico } from '../../comun/decoradores/publico.decorator';
import { Roles } from '../../comun/decoradores/roles.decorator';
import { UsuarioActual } from '../../comun/decoradores/usuario-actual.decorator';
import type { UsuarioAutenticado } from '../../comun/tipos/usuario-autenticado';
import { ConfiguracionService } from './configuracion.service';

@ApiTags('Configuracion')
@Controller('configuracion')
export class ConfiguracionController {
  constructor(private readonly configuracion: ConfiguracionService) {}

  @Get()
  @Publico()
  @ApiOperation({ summary: 'Todos los ajustes del sitio' })
  listar() {
    return this.configuracion.listar();
  }

  @Get(':clave')
  @Publico()
  @ApiOperation({ summary: 'Valor de una clave' })
  obtener(@Param('clave') clave: string) {
    return this.configuracion.obtener(clave);
  }

  @Put(':clave')
  @Roles(Rol.ADMIN)
  @ApiCookieAuth('acceso')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        valor: { type: 'object' },
        descripcion: { type: 'string' },
      },
    },
  })
  @ApiOperation({ summary: 'Define el valor de una clave' })
  guardar(
    @Param('clave') clave: string,
    @Body('valor') valor: Prisma.InputJsonValue,
    @UsuarioActual() actor: UsuarioAutenticado,
    @Body('descripcion') descripcion?: string,
  ) {
    return this.configuracion.guardar(clave, valor, actor, descripcion);
  }
}
