import type { InscripcionAdmin, ResumenInscripciones } from '@plataforma/types';
import { ESTADOS_INSCRIPCION, NOMBRE_ESTADO_INSCRIPCION } from '@plataforma/types';
import Link from 'next/link';
import { Insignia, cn, variantesBoton } from '@plataforma/ui';
import { EncabezadoPanel } from '../../../componentes/panel/encabezado';
import { Filtros } from '../../../componentes/panel/filtros';
import { Celda, Fila, Tabla } from '../../../componentes/panel/tabla';
import { Paginador } from '../../../componentes/paginador';
import { fechaCorta } from '../../../lib/formato';
import { exigirAdmin, listarPanel, numeroDePagina, obtenerPanel } from '../../../lib/panel';

/**
 * Bandeja de admisiones.
 *
 * Solo administradores: son datos personales de aspirantes y la API los
 * restringe a ese rol, no al de editor.
 *
 * El nombre y el correo se leen de las respuestas porque el cuestionario es
 * versionado y sus preguntas pueden cambiar. Se usan los ids convencionales
 * (`nombre`, `apellido`, `email`) y, si una version los renombra, la columna
 * queda vacia en vez de mostrar un dato equivocado.
 */
const TONO = {
  NUEVA: 'amarillo',
  EN_REVISION: 'neutro',
  CONTACTADA: 'morado',
  ADMITIDA: 'verde',
  DESCARTADA: 'naranja',
} as const;

function respuesta(inscripcion: InscripcionAdmin, clave: string): string {
  const valor = inscripcion.respuestas[clave];
  return valor === undefined ? '' : String(valor);
}

export default async function PaginaInscripcionesPanel({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string; estado?: string; convocatoria?: string }>;
}) {
  await exigirAdmin();
  const { pagina, estado, convocatoria } = await searchParams;

  const [listado, resumen] = await Promise.all([
    listarPanel<InscripcionAdmin>('/inscripciones/admin', {
      pagina: numeroDePagina(pagina),
      limite: 20,
      estado,
      convocatoria,
    }),
    obtenerPanel<ResumenInscripciones>('/inscripciones/admin/resumen'),
  ]);

  return (
    <>
      <EncabezadoPanel
        titulo="Inscripciones"
        descripcion="Lo que llega del cuestionario del sitio. Cada cambio de estado lo ve el aspirante en su portal."
        acciones={
          <Link
            href="/admin/inscripciones/csv"
            prefetch={false}
            className={cn(variantesBoton({ variante: 'secundario' }))}
          >
            Descargar CSV
          </Link>
        }
      />

      {resumen && (
        <div className="flex flex-wrap gap-2">
          {ESTADOS_INSCRIPCION.map((valor) => (
            <Link
              key={valor}
              href={`/admin/inscripciones?estado=${valor}`}
              className="border-borde rounded-sutil hover:border-azul text-menor border px-3 py-1.5 font-semibold"
            >
              {NOMBRE_ESTADO_INSCRIPCION[valor]}: {resumen.porEstado[valor]}
            </Link>
          ))}
        </div>
      )}

      <Filtros
        estado={estado}
        etiquetaEstado="Estado"
        placeholder="La búsqueda por texto no aplica aquí"
        opciones={ESTADOS_INSCRIPCION.map((valor) => ({
          valor,
          etiqueta: NOMBRE_ESTADO_INSCRIPCION[valor],
        }))}
      />

      {listado.datos.length === 0 ? (
        <p className="text-texto-suave">No hay inscripciones que coincidan con el filtro.</p>
      ) : (
        <Tabla cabeceras={['Aspirante', 'Correo', 'Convocatoria', 'Canal', 'Estado', 'Recibida']}>
          {listado.datos.map((inscripcion) => (
            <Fila key={inscripcion.id}>
              <Celda>
                <Link
                  href={`/admin/inscripciones/${inscripcion.id}`}
                  className="font-semibold underline-offset-4 hover:underline"
                >
                  {`${respuesta(inscripcion, 'nombre')} ${respuesta(inscripcion, 'apellido')}`.trim() ||
                    'Sin nombre'}
                </Link>
                {inscripcion.aspirante && (
                  <p className="text-micro text-texto-tenue">Tiene cuenta en la plataforma</p>
                )}
              </Celda>
              <Celda>
                {inscripcion.aspirante?.email ?? respuesta(inscripcion, 'email') ?? '—'}
              </Celda>
              <Celda ancho="estrecha">{inscripcion.convocatoria}</Celda>
              <Celda ancho="estrecha">{inscripcion.canal ?? '—'}</Celda>
              <Celda ancho="estrecha">
                <Insignia tono={TONO[inscripcion.estado]}>
                  {NOMBRE_ESTADO_INSCRIPCION[inscripcion.estado]}
                </Insignia>
              </Celda>
              <Celda ancho="estrecha">{fechaCorta(inscripcion.creadoEn)}</Celda>
            </Fila>
          ))}
        </Tabla>
      )}

      <Paginador
        base="/admin/inscripciones"
        meta={listado.meta}
        parametros={{ estado, convocatoria }}
      />
    </>
  );
}
