import type { UsuarioAdmin } from '@plataforma/types';
import { ESTADOS_USUARIO, NOMBRE_ESTADO_USUARIO, NOMBRE_ROL, ROLES } from '@plataforma/types';
import { Insignia, Tarjeta, TarjetaCuerpo } from '@plataforma/ui';
import { EncabezadoPanel } from '../../../componentes/panel/encabezado';
import { Filtros } from '../../../componentes/panel/filtros';
import { FilaUsuario, FormularioInvitacion } from '../../../componentes/panel/personas';
import { Celda, Fila, Tabla } from '../../../componentes/panel/tabla';
import { Paginador } from '../../../componentes/paginador';
import { fechaCorta } from '../../../lib/formato';
import { exigirAdmin, listarPanel, numeroDePagina } from '../../../lib/panel';

/**
 * Personas con cuenta en la plataforma.
 *
 * Solo administradores. No hay borrado de cuentas: se suspenden, porque las
 * novedades publicadas y los registros a eventos conservan a quien los hizo.
 *
 * El filtro de la cabecera filtra por estado de la cuenta, no por rol: para
 * encontrar a alguien se busca por nombre o correo, que es lo que una persona
 * recuerda.
 */
export default async function PaginaUsuariosPanel({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string; buscar?: string; estado?: string }>;
}) {
  const perfil = await exigirAdmin();
  const { pagina, buscar, estado } = await searchParams;

  const listado = await listarPanel<UsuarioAdmin>('/usuarios', {
    pagina: numeroDePagina(pagina),
    limite: 20,
    buscar,
    estado,
  });

  return (
    <>
      <EncabezadoPanel
        titulo="Personas"
        descripcion="Cuentas del panel y de los portales. Las invitaciones las activa cada persona con su propia contraseña."
      />

      <Tarjeta>
        <TarjetaCuerpo className="gap-5">
          <h2 className="text-titulo-4 font-bold">Invitar a alguien</h2>
          <p className="text-menor text-texto-suave">
            {ROLES.map((rol) => `${NOMBRE_ROL[rol]}`).join(' · ')}
          </p>
          <FormularioInvitacion />
        </TarjetaCuerpo>
      </Tarjeta>

      <Filtros
        buscar={buscar}
        estado={estado}
        etiquetaEstado="Estado de la cuenta"
        placeholder="Buscar por nombre o correo"
        opciones={ESTADOS_USUARIO.map((valor) => ({
          valor,
          etiqueta: NOMBRE_ESTADO_USUARIO[valor],
        }))}
      />

      {listado.datos.length === 0 ? (
        <p className="text-texto-suave">No hay cuentas que coincidan con el filtro.</p>
      ) : (
        <Tabla cabeceras={['Persona', 'Estado', 'Último ingreso', 'Rol y estado']}>
          {listado.datos.map((usuario) => (
            <Fila key={usuario.id}>
              <Celda>
                <p className="font-semibold">
                  {usuario.nombre} {usuario.apellido ?? ''}
                </p>
                <p className="text-micro text-texto-tenue break-all">{usuario.email}</p>
              </Celda>
              <Celda ancho="estrecha">
                <div className="flex flex-col items-start gap-1">
                  <Insignia
                    tono={
                      usuario.estado === 'ACTIVO'
                        ? 'verde'
                        : usuario.estado === 'INVITADO'
                          ? 'amarillo'
                          : 'naranja'
                    }
                  >
                    {NOMBRE_ESTADO_USUARIO[usuario.estado]}
                  </Insignia>
                  {!usuario.emailVerificadoEn && <Insignia>Correo sin verificar</Insignia>}
                </div>
              </Celda>
              <Celda ancho="estrecha">
                {usuario.ultimoIngresoEn ? fechaCorta(usuario.ultimoIngresoEn) : 'Nunca'}
              </Celda>
              <Celda>
                <FilaUsuario usuario={usuario} esYo={usuario.id === perfil.id} />
              </Celda>
            </Fila>
          ))}
        </Tabla>
      )}

      <Paginador base="/admin/usuarios" meta={listado.meta} parametros={{ buscar, estado }} />
    </>
  );
}
