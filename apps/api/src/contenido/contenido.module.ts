import { Module } from '@nestjs/common';
import { ConfiguracionController } from './configuracion/configuracion.controller';
import { ConfiguracionService } from './configuracion/configuracion.service';
import { EventosController } from './eventos/eventos.controller';
import { EventosService } from './eventos/eventos.service';
import { GaleriasController } from './galerias/galerias.controller';
import { GaleriasService } from './galerias/galerias.service';
import { GraduadosController } from './graduados/graduados.controller';
import { GraduadosService } from './graduados/graduados.service';
import { CloudinaryService } from './medios/cloudinary.service';
import { MediosController } from './medios/medios.controller';
import { MediosService } from './medios/medios.service';
import { NovedadesController } from './novedades/novedades.controller';
import { NovedadesService } from './novedades/novedades.service';
import { PaginasController } from './paginas/paginas.controller';
import { PaginasService } from './paginas/paginas.service';
import { TrayectoriasController } from './trayectorias/trayectorias.controller';
import { TrayectoriasService } from './trayectorias/trayectorias.service';

@Module({
  controllers: [
    NovedadesController,
    EventosController,
    PaginasController,
    GaleriasController,
    GraduadosController,
    TrayectoriasController,
    MediosController,
    ConfiguracionController,
  ],
  providers: [
    NovedadesService,
    EventosService,
    PaginasService,
    GaleriasService,
    GraduadosService,
    TrayectoriasService,
    MediosService,
    CloudinaryService,
    ConfiguracionService,
  ],
})
export class ContenidoModule {}
