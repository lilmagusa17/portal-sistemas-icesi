import type { Metadata } from 'next';
import {
  Alerta,
  AreaTexto,
  BloqueDestacado,
  Boton,
  Campo,
  Contenedor,
  EncabezadoSeccion,
  IconoAtencion,
  IconoBuscar,
  IconoCalendario,
  IconoCerrar,
  IconoCorreo,
  IconoDescargar,
  IconoDocumento,
  IconoEnlaceExterno,
  IconoFlechaAbajo,
  IconoFlechaDerecha,
  IconoImagen,
  IconoMenu,
  IconoReloj,
  IconoReproducir,
  IconoTelefono,
  IconoUbicacion,
  IconoUsuario,
  IconoVerificado,
  Insignia,
  Seccion,
  Tarjeta,
  TarjetaCuerpo,
  TarjetaPie,
  TarjetaTexto,
  TarjetaTitulo,
} from '@plataforma/ui';

export const metadata: Metadata = {
  title: 'Sistema visual',
  description: 'Referencia interna de tokens, tipografía, componentes e iconos del programa.',
  robots: { index: false, follow: false },
};

const PALETA_PRINCIPAL = [
  { nombre: 'Azul Icesi', hex: '#5454e9', pantone: 'Pantone 2131 C', clase: 'bg-azul' },
  {
    nombre: 'Blanco',
    hex: '#ffffff',
    pantone: '—',
    clase: 'bg-blanco border border-borde',
  },
];

const PALETA_COMPLEMENTARIA = [
  { nombre: 'Morado Icesi', hex: '#865cf0', pantone: 'Pantone 2665 C', clase: 'bg-morado' },
  { nombre: 'Verde Icesi', hex: '#4cb979', pantone: 'Pantone 2251 C', clase: 'bg-verde' },
  { nombre: 'Amarillo Icesi', hex: '#e4eb60', pantone: 'Pantone 381 C', clase: 'bg-amarillo' },
  { nombre: 'Naranja Icesi', hex: '#e9683b', pantone: 'Pantone Orange 21 C', clase: 'bg-naranja' },
  { nombre: 'Gris 1', hex: '#88898c', pantone: 'Pantone 423 C', clase: 'bg-gris-1' },
  { nombre: 'Gris 2', hex: '#cecfd4', pantone: 'Pantone 420 C', clase: 'bg-gris-2' },
  { nombre: 'Negro', hex: '#000000', pantone: 'Process Black C', clase: 'bg-negro' },
];

const ESCALA = [
  { token: 'text-despliegue', clase: 'text-despliegue', muestra: 'Despliegue' },
  { token: 'text-titulo-1', clase: 'text-titulo-1', muestra: 'Título 1' },
  { token: 'text-titulo-2', clase: 'text-titulo-2', muestra: 'Título 2' },
  { token: 'text-titulo-3', clase: 'text-titulo-3', muestra: 'Título 3' },
  { token: 'text-titulo-4', clase: 'text-titulo-4', muestra: 'Título 4' },
  { token: 'text-guia', clase: 'text-guia', muestra: 'Texto guía' },
  { token: 'text-base', clase: 'text-base', muestra: 'Texto de cuerpo' },
  { token: 'text-menor', clase: 'text-menor', muestra: 'Texto menor' },
  { token: 'text-micro', clase: 'text-micro', muestra: 'Texto micro' },
];

const PESOS = [
  { nombre: 'ExtraLight', clase: 'font-extralight' },
  { nombre: 'Light', clase: 'font-light' },
  { nombre: 'Regular', clase: 'font-normal' },
  { nombre: 'Medium', clase: 'font-medium' },
  { nombre: 'SemiBold', clase: 'font-semibold' },
  { nombre: 'Bold', clase: 'font-bold' },
  { nombre: 'ExtraBold', clase: 'font-extrabold' },
];

const ICONOS = [
  { nombre: 'FlechaDerecha', Componente: IconoFlechaDerecha },
  { nombre: 'FlechaAbajo', Componente: IconoFlechaAbajo },
  { nombre: 'Calendario', Componente: IconoCalendario },
  { nombre: 'Reloj', Componente: IconoReloj },
  { nombre: 'Ubicacion', Componente: IconoUbicacion },
  { nombre: 'Usuario', Componente: IconoUsuario },
  { nombre: 'Correo', Componente: IconoCorreo },
  { nombre: 'Telefono', Componente: IconoTelefono },
  { nombre: 'Descargar', Componente: IconoDescargar },
  { nombre: 'EnlaceExterno', Componente: IconoEnlaceExterno },
  { nombre: 'Menu', Componente: IconoMenu },
  { nombre: 'Cerrar', Componente: IconoCerrar },
  { nombre: 'Buscar', Componente: IconoBuscar },
  { nombre: 'Reproducir', Componente: IconoReproducir },
  { nombre: 'Imagen', Componente: IconoImagen },
  { nombre: 'Documento', Componente: IconoDocumento },
  { nombre: 'Verificado', Componente: IconoVerificado },
  { nombre: 'Atencion', Componente: IconoAtencion },
];

function Muestra({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-titulo-4 font-bold">{titulo}</h3>
      {children}
    </div>
  );
}

export default function PaginaSistemaVisual() {
  return (
    <main>
      <Seccion fondo="azul" className="py-12">
        <Contenedor className="flex flex-col gap-3">
          <p className="text-menor font-semibold tracking-wide uppercase opacity-80">
            Referencia interna
          </p>
          <h1 className="text-titulo-1 font-extrabold">Sistema visual</h1>
          <p className="text-guia max-w-2xl opacity-90">
            Tokens, tipografía, componentes e iconos derivados del Manual de identidad Icesi 2026-2.
            Esta página no se indexa y no forma parte del sitio público.
          </p>
        </Contenedor>
      </Seccion>

      <Seccion>
        <Contenedor className="flex flex-col gap-10">
          <EncabezadoSeccion
            antetitulo="Color"
            titulo="Paleta"
            descripcion="La paleta principal son dos colores: azul Icesi y blanco. La complementaria nunca se aplica de manera independiente a la principal."
          />

          <Muestra titulo="Principal">
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {PALETA_PRINCIPAL.map((color) => (
                <li key={color.nombre} className="flex flex-col gap-2">
                  <div className={`h-24 rounded-media ${color.clase}`} />
                  <div className="flex flex-col">
                    <span className="text-menor font-semibold">{color.nombre}</span>
                    <span className="text-micro text-texto-suave font-mono">{color.hex}</span>
                    <span className="text-micro text-texto-tenue">{color.pantone}</span>
                  </div>
                </li>
              ))}
            </ul>
          </Muestra>

          <Muestra titulo="Complementaria">
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {PALETA_COMPLEMENTARIA.map((color) => (
                <li key={color.nombre} className="flex flex-col gap-2">
                  <div className={`h-24 rounded-media ${color.clase}`} />
                  <div className="flex flex-col">
                    <span className="text-menor font-semibold">{color.nombre}</span>
                    <span className="text-micro text-texto-suave font-mono">{color.hex}</span>
                    <span className="text-micro text-texto-tenue">{color.pantone}</span>
                  </div>
                </li>
              ))}
            </ul>
          </Muestra>

          <Alerta tono="atencion" titulo="Reglas de contraste" icono={<IconoAtencion />}>
            El amarillo y el verde no alcanzan contraste como color de texto: solo se usan como
            fondo con texto negro. El morado cumple únicamente en titulares (texto grande). El
            script <code className="font-mono">pnpm --filter @plataforma/ui contraste</code> lo
            verifica en cada build del CI.
          </Alerta>
        </Contenedor>
      </Seccion>

      <Seccion fondo="sutil">
        <Contenedor className="flex flex-col gap-10">
          <EncabezadoSeccion
            antetitulo="Tipografía"
            titulo="Plus Jakarta Sans"
            descripcion="La jerarquía se construye con pesos, no con familias distintas. El texto se alinea a la izquierda y el interlineado es holgado."
          />

          <Muestra titulo="Escala">
            <ul className="flex flex-col gap-4">
              {ESCALA.map((nivel) => (
                <li
                  key={nivel.token}
                  className="border-borde flex flex-col gap-1 border-b pb-4 last:border-0"
                >
                  <span className="text-micro text-texto-tenue font-mono">{nivel.token}</span>
                  <span className={`${nivel.clase} font-extrabold`}>{nivel.muestra}</span>
                </li>
              ))}
            </ul>
          </Muestra>

          <Muestra titulo="Pesos">
            <ul className="flex flex-col gap-2">
              {PESOS.map((peso) => (
                <li key={peso.nombre} className={`text-titulo-4 ${peso.clase}`}>
                  {peso.nombre} · Ingeniería de Sistemas
                </li>
              ))}
            </ul>
          </Muestra>
        </Contenedor>
      </Seccion>

      <Seccion>
        <Contenedor className="flex flex-col gap-10">
          <EncabezadoSeccion
            antetitulo="Componentes"
            titulo="Piezas base"
            tituloEnAcento
            descripcion="Todo lo que se arme en el sitio sale de aquí. Si algo necesita CSS a mano, falta un componente."
          />

          <Muestra titulo="Botones">
            <div className="flex flex-wrap items-center gap-3">
              <Boton>Inscríbete</Boton>
              <Boton variante="secundario">Conoce el programa</Boton>
              <Boton variante="fantasma">Ver eventos</Boton>
              <Boton variante="enlace">Descargar folleto</Boton>
              <Boton iconoDerecha={<IconoFlechaDerecha />}>Con icono</Boton>
              <Boton disabled>Deshabilitado</Boton>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Boton tamano="pequeno">Pequeño</Boton>
              <Boton tamano="medio">Medio</Boton>
              <Boton tamano="grande">Grande</Boton>
            </div>
          </Muestra>

          <Muestra titulo="Insignias">
            <div className="flex flex-wrap items-center gap-3">
              <Insignia tono="azul">Presencial</Insignia>
              <Insignia tono="morado">Nuevo</Insignia>
              <Insignia tono="verde">Publicado</Insignia>
              <Insignia tono="amarillo">Borrador</Insignia>
              <Insignia tono="naranja">Cupos limitados</Insignia>
              <Insignia>Neutro</Insignia>
            </div>
          </Muestra>

          <Muestra titulo="Tarjetas">
            <div className="grid gap-6 sm:grid-cols-3">
              {['Open House 26-1', 'Visita a Perficient', 'Charla de egresados'].map((titulo) => (
                <Tarjeta key={titulo} interactiva>
                  <div className="bg-fondo-sutil text-texto-tenue flex h-36 items-center justify-center">
                    <IconoImagen className="size-8" />
                  </div>
                  <TarjetaCuerpo>
                    <Insignia tono="azul">Evento</Insignia>
                    <TarjetaTitulo>{titulo}</TarjetaTitulo>
                    <TarjetaTexto>
                      Texto placeholder. El contenido real lo carga el programa desde el panel
                      administrativo.
                    </TarjetaTexto>
                  </TarjetaCuerpo>
                  <TarjetaPie>
                    <IconoCalendario className="size-4" />
                    <span className="text-menor text-texto-suave">Por definir</span>
                  </TarjetaPie>
                </Tarjeta>
              ))}
            </div>
          </Muestra>

          <Muestra titulo="Formularios">
            <div className="grid max-w-2xl gap-5">
              <Campo etiqueta="Nombres" placeholder="Tu nombre" />
              <Campo
                etiqueta="Correo electrónico"
                type="email"
                ayuda="A este correo llega la confirmación de tu inscripción."
                placeholder="nombre@correo.com"
              />
              <Campo
                etiqueta="Teléfono"
                error="Escribe un número de 10 dígitos."
                defaultValue="300"
              />
              <AreaTexto etiqueta="¿Qué te interesa del programa?" placeholder="Cuéntanos" />
            </div>
          </Muestra>

          <Muestra titulo="Alertas">
            <div className="flex max-w-2xl flex-col gap-4">
              <Alerta titulo="Información" icono={<IconoVerificado />}>
                Tu inscripción quedó registrada. El programa te contacta en los próximos días.
              </Alerta>
              <Alerta tono="exito" titulo="Publicado" icono={<IconoVerificado />}>
                La novedad ya es visible en el sitio público.
              </Alerta>
              <Alerta tono="atencion" titulo="Revisa los campos" icono={<IconoAtencion />}>
                Faltan datos obligatorios en el formulario.
              </Alerta>
            </div>
          </Muestra>

          <Muestra titulo="Bloques de color">
            <div className="grid gap-4 sm:grid-cols-3">
              <BloqueDestacado tono="amarillo">
                <p className="font-bold">9 semestres</p>
                <p className="text-menor">Duración del programa</p>
              </BloqueDestacado>
              <BloqueDestacado tono="verde">
                <p className="font-bold">144 créditos</p>
                <p className="text-menor">Plan de estudios</p>
              </BloqueDestacado>
              <BloqueDestacado tono="naranja">
                <p className="font-bold">Acreditación ABET</p>
                <p className="text-menor">Reconocimiento internacional</p>
              </BloqueDestacado>
            </div>
          </Muestra>
        </Contenedor>
      </Seccion>

      <Seccion fondo="sutil">
        <Contenedor className="flex flex-col gap-10">
          <EncabezadoSeccion
            antetitulo="Iconografía"
            titulo="Iconos funcionales"
            descripcion="Esquinas angulares, terminaciones rectas, grosor de línea uniforme y trazo, nunca plasta de color."
          />
          <ul className="grid grid-cols-3 gap-4 sm:grid-cols-6">
            {ICONOS.map(({ nombre, Componente }) => (
              <li
                key={nombre}
                className="border-borde bg-blanco rounded-media flex flex-col items-center gap-2 border p-4"
              >
                <Componente className="text-azul size-7" />
                <span className="text-micro text-texto-suave text-center">{nombre}</span>
              </li>
            ))}
          </ul>
        </Contenedor>
      </Seccion>
    </main>
  );
}
