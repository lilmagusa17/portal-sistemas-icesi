import { Body, Controller, Get, HttpCode, HttpStatus, Patch, Post, Req, Res } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { Publico } from '../comun/decoradores/publico.decorator';
import { UsuarioActual } from '../comun/decoradores/usuario-actual.decorator';
import type { UsuarioAutenticado } from '../comun/tipos/usuario-autenticado';
import { AuthService, type Contexto, type SesionEmitida } from './auth.service';
import {
  ActualizarPerfilDto,
  CambiarPasswordDto,
  IngresoDto,
  MensajeDto,
  PerfilDto,
  RegistroDto,
  RestablecerDto,
  SolicitarRecuperacionDto,
  VerificarEmailDto,
} from './dto/auth.dto';
import {
  COOKIE_ACCESO,
  COOKIE_REFRESCO,
  RUTA_COOKIE_REFRESCO,
  TokensService,
} from './tokens.service';

/** Limite estricto para los endpoints que aceptan credenciales. */
const LIMITE_CREDENCIALES = { corto: { limit: 5, ttl: 60_000 } };

@ApiTags('Autenticacion')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly tokens: TokensService,
  ) {}

  private contexto(peticion: Request): Contexto {
    return {
      ip: peticion.ip ?? null,
      agenteUsuario: peticion.get('user-agent') ?? null,
    };
  }

  private ponerCookies(respuesta: Response, sesion: SesionEmitida): void {
    respuesta.cookie(
      COOKIE_ACCESO,
      sesion.tokenAcceso,
      this.tokens.opcionesCookie(this.tokens.milisegundosAcceso()),
    );
    respuesta.cookie(
      COOKIE_REFRESCO,
      sesion.tokenRefresco,
      this.tokens.opcionesCookie(this.tokens.milisegundosRefresco(), RUTA_COOKIE_REFRESCO),
    );
  }

  private limpiarCookies(respuesta: Response): void {
    respuesta.clearCookie(COOKIE_ACCESO, this.tokens.opcionesCookie(0));
    respuesta.clearCookie(COOKIE_REFRESCO, this.tokens.opcionesCookie(0, RUTA_COOKIE_REFRESCO));
  }

  private leerRefresco(peticion: Request): string | undefined {
    const cookies = peticion.cookies as Record<string, string> | undefined;
    return cookies?.[COOKIE_REFRESCO];
  }

  @Post('registro')
  @Publico()
  @Throttle(LIMITE_CREDENCIALES)
  @ApiOperation({ summary: 'Crea una cuenta de aspirante' })
  @ApiOkResponse({ type: PerfilDto })
  async registro(
    @Body() dto: RegistroDto,
    @Req() peticion: Request,
    @Res({ passthrough: true }) respuesta: Response,
  ): Promise<PerfilDto> {
    const sesion = await this.auth.registrar(dto, this.contexto(peticion));
    this.ponerCookies(respuesta, sesion);
    return this.auth.perfil(sesion.usuario.id);
  }

  @Post('ingreso')
  @Publico()
  @HttpCode(HttpStatus.OK)
  @Throttle(LIMITE_CREDENCIALES)
  @ApiOperation({ summary: 'Inicia sesion y deja las cookies de sesion' })
  @ApiOkResponse({ type: PerfilDto })
  async ingreso(
    @Body() dto: IngresoDto,
    @Req() peticion: Request,
    @Res({ passthrough: true }) respuesta: Response,
  ): Promise<PerfilDto> {
    const sesion = await this.auth.ingresar(dto, this.contexto(peticion));
    this.ponerCookies(respuesta, sesion);
    return this.auth.perfil(sesion.usuario.id);
  }

  @Post('refrescar')
  @Publico()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rota el token de refresco y renueva el de acceso' })
  @ApiOkResponse({ type: PerfilDto })
  async refrescar(
    @Req() peticion: Request,
    @Res({ passthrough: true }) respuesta: Response,
  ): Promise<PerfilDto> {
    const sesion = await this.auth.refrescar(this.leerRefresco(peticion), this.contexto(peticion));
    this.ponerCookies(respuesta, sesion);
    return this.auth.perfil(sesion.usuario.id);
  }

  @Post('salir')
  @Publico()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cierra la sesion actual' })
  @ApiOkResponse({ type: MensajeDto })
  async salir(
    @Req() peticion: Request,
    @Res({ passthrough: true }) respuesta: Response,
  ): Promise<MensajeDto> {
    await this.auth.cerrarSesion(this.leerRefresco(peticion));
    this.limpiarCookies(respuesta);
    return { mensaje: 'Sesión cerrada' };
  }

  @Get('yo')
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Perfil del usuario autenticado' })
  @ApiOkResponse({ type: PerfilDto })
  async yo(@UsuarioActual() usuario: UsuarioAutenticado): Promise<PerfilDto> {
    return this.auth.perfil(usuario.id);
  }

  @Patch('yo')
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Cambia el nombre de la propia cuenta' })
  @ApiOkResponse({ type: PerfilDto })
  async actualizarYo(
    @UsuarioActual() usuario: UsuarioAutenticado,
    @Body() dto: ActualizarPerfilDto,
  ): Promise<PerfilDto> {
    return this.auth.actualizarPerfil(usuario.id, dto.nombre, dto.apellido);
  }

  @Post('verificar-correo')
  @Publico()
  @HttpCode(HttpStatus.OK)
  @Throttle(LIMITE_CREDENCIALES)
  @ApiOperation({ summary: 'Confirma el correo con el token enviado' })
  @ApiOkResponse({ type: MensajeDto })
  async verificarCorreo(@Body() dto: VerificarEmailDto): Promise<MensajeDto> {
    await this.auth.verificarEmail(dto.token);
    return { mensaje: 'Correo confirmado' };
  }

  @Post('recuperar')
  @Publico()
  @HttpCode(HttpStatus.OK)
  @Throttle(LIMITE_CREDENCIALES)
  @ApiOperation({ summary: 'Solicita un enlace para restablecer la contrasena' })
  @ApiOkResponse({ type: MensajeDto })
  async recuperar(@Body() dto: SolicitarRecuperacionDto): Promise<MensajeDto> {
    await this.auth.solicitarRecuperacion(dto.email);
    // Respuesta identica exista o no la cuenta.
    return {
      mensaje: 'Si el correo tiene una cuenta, enviamos un enlace para restablecer la contraseña',
    };
  }

  @Post('restablecer')
  @Publico()
  @HttpCode(HttpStatus.OK)
  @Throttle(LIMITE_CREDENCIALES)
  @ApiOperation({ summary: 'Define una contrasena nueva con el token recibido' })
  @ApiOkResponse({ type: MensajeDto })
  async restablecer(
    @Body() dto: RestablecerDto,
    @Res({ passthrough: true }) respuesta: Response,
  ): Promise<MensajeDto> {
    await this.auth.restablecer(dto.token, dto.password);
    this.limpiarCookies(respuesta);
    return { mensaje: 'Contraseña actualizada, vuelve a ingresar' };
  }

  @Post('activar-invitacion')
  @Publico()
  @HttpCode(HttpStatus.OK)
  @Throttle(LIMITE_CREDENCIALES)
  @ApiOperation({ summary: 'Activa una cuenta creada desde el panel' })
  @ApiOkResponse({ type: MensajeDto })
  async activarInvitacion(@Body() dto: RestablecerDto): Promise<MensajeDto> {
    await this.auth.activarInvitacion(dto.token, dto.password);
    return { mensaje: 'Cuenta activada, ya puedes ingresar' };
  }

  @Post('cambiar-password')
  @HttpCode(HttpStatus.OK)
  @ApiCookieAuth('acceso')
  @ApiOperation({ summary: 'Cambia la contrasena del usuario autenticado' })
  @ApiOkResponse({ type: MensajeDto })
  async cambiarPassword(
    @UsuarioActual() usuario: UsuarioAutenticado,
    @Body() dto: CambiarPasswordDto,
    @Res({ passthrough: true }) respuesta: Response,
  ): Promise<MensajeDto> {
    await this.auth.cambiarPassword(usuario.id, dto.passwordActual, dto.passwordNueva);
    this.limpiarCookies(respuesta);
    return { mensaje: 'Contraseña actualizada, vuelve a ingresar' };
  }
}
