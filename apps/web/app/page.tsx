import type { Salud } from '@plataforma/types';
import {
  BloqueDestacado,
  Boton,
  Contenedor,
  EncabezadoSeccion,
  IconoFlechaDerecha,
  IconoVerificado,
  Insignia,
  Seccion,
  Tarjeta,
  TarjetaCuerpo,
  TarjetaTexto,
  TarjetaTitulo,
} from '@plataforma/ui';

const API_URL = process.env.API_URL ?? 'http://localhost:3001/api/v1';

async function obtenerEstadoApi(): Promise<Salud | null> {
  try {
    const respuesta = await fetch(`${API_URL}/health`, { cache: 'no-store' });
    if (!respuesta.ok) return null;
    return (await respuesta.json()) as Salud;
  } catch {
    return null;
  }
}

export default async function PaginaInicio() {
  const salud = await obtenerEstadoApi();

  return (
    <main>
      <Seccion fondo="azul" className="py-20 sm:py-28">
        <Contenedor className="flex max-w-3xl flex-col items-start gap-6">
          <Insignia tono="morado">Universidad Icesi</Insignia>
          <h1 className="text-titulo-1 sm:text-despliegue font-extrabold">
            Ingeniería de Sistemas
          </h1>
          <p className="text-guia opacity-90">
            Plataforma del programa en construcción. El contenido que ves es placeholder: textos,
            fotos y videos entran cuando el programa los entregue.
          </p>
          <div className="flex flex-wrap gap-3">
            <Boton
              variante="secundario"
              iconoDerecha={<IconoFlechaDerecha />}
              className="border-blanco text-azul bg-blanco hover:bg-morado hover:text-blanco hover:border-morado"
            >
              Conoce el programa
            </Boton>
            <Boton
              variante="fantasma"
              className="text-blanco hover:bg-morado"
              iconoDerecha={<IconoFlechaDerecha />}
            >
              Ver sistema visual
            </Boton>
          </div>
        </Contenedor>
      </Seccion>

      <Seccion>
        <Contenedor className="flex flex-col gap-10">
          <EncabezadoSeccion
            antetitulo="Fase 3"
            titulo="Sistema visual aplicado"
            tituloEnAcento
            descripcion="Tokens, tipografía Plus Jakarta Sans, componentes e iconos del manual de marca Icesi 2026-2."
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <BloqueDestacado tono="amarillo">
              <p className="text-titulo-3 font-extrabold">9</p>
              <p className="text-menor">semestres</p>
            </BloqueDestacado>
            <BloqueDestacado tono="verde">
              <p className="text-titulo-3 font-extrabold">144</p>
              <p className="text-menor">créditos</p>
            </BloqueDestacado>
            <BloqueDestacado tono="naranja">
              <p className="text-titulo-3 font-extrabold">ABET</p>
              <p className="text-menor">acreditación internacional</p>
            </BloqueDestacado>
          </div>
        </Contenedor>
      </Seccion>

      <Seccion fondo="sutil">
        <Contenedor>
          <Tarjeta className="max-w-xl">
            <TarjetaCuerpo>
              <div className="flex items-center gap-2">
                <IconoVerificado className={salud ? 'text-verde' : 'text-naranja'} />
                <TarjetaTitulo>Estado del entorno</TarjetaTitulo>
              </div>
              <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
                <dt className="font-semibold">Web</dt>
                <dd className="text-texto-suave">Next.js 15 · en línea</dd>
                <dt className="font-semibold">API</dt>
                <dd className="text-texto-suave">
                  {salud ? `NestJS · ${salud.estado}` : 'sin conexión'}
                </dd>
                <dt className="font-semibold">Base de datos</dt>
                <dd className="text-texto-suave">{salud?.baseDeDatos ?? 'sin conexión'}</dd>
              </dl>
              {!salud && (
                <TarjetaTexto>
                  Levanta la API con <code className="font-mono">pnpm dev</code> y la base de datos
                  con <code className="font-mono">pnpm db:up</code>.
                </TarjetaTexto>
              )}
            </TarjetaCuerpo>
          </Tarjeta>
        </Contenedor>
      </Seccion>
    </main>
  );
}
