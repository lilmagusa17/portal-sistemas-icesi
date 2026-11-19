import { ALCANCE_ROL, NOMBRE_ROL } from '@plataforma/types';
import { Alerta, Insignia, Tarjeta, TarjetaCuerpo } from '@plataforma/ui';
import { EncabezadoPanel } from '../../../componentes/panel/encabezado';
import { FormularioPassword } from '../../../componentes/panel/personas';
import { exigirPanel } from '../../../lib/panel';

/**
 * Perfil de quien administra.
 *
 * Lo unico que se edita es la contrasena. El nombre y el rol los cambia un
 * administrador desde Personas, y el correo no se toca: cambiarlo arrastra la
 * verificacion y las sesiones, y no es parte de esta fase.
 */
export default async function PaginaPerfilPanel() {
  const perfil = await exigirPanel();

  return (
    <>
      <EncabezadoPanel titulo="Mi perfil" descripcion="Tu cuenta y tu acceso al panel." />

      <div className="grid gap-8 lg:grid-cols-2">
        <Tarjeta>
          <TarjetaCuerpo className="gap-4">
            <h2 className="text-titulo-4 font-bold">Tus datos</h2>
            <dl className="flex flex-col gap-3">
              <div className="flex flex-col">
                <dt className="text-micro text-texto-tenue font-semibold tracking-wide uppercase">
                  Nombre
                </dt>
                <dd className="text-menor font-semibold">
                  {perfil.nombre} {perfil.apellido ?? ''}
                </dd>
              </div>
              <div className="flex flex-col">
                <dt className="text-micro text-texto-tenue font-semibold tracking-wide uppercase">
                  Correo
                </dt>
                <dd className="text-menor font-semibold break-all">{perfil.email}</dd>
              </div>
              <div className="flex flex-col gap-1">
                <dt className="text-micro text-texto-tenue font-semibold tracking-wide uppercase">
                  Rol
                </dt>
                <dd>
                  <Insignia tono="azul">{NOMBRE_ROL[perfil.rol]}</Insignia>
                </dd>
                <dd className="text-micro text-texto-suave">{ALCANCE_ROL[perfil.rol]}</dd>
              </div>
            </dl>

            {!perfil.emailVerificado && (
              <Alerta tono="atencion" titulo="Tu correo no está verificado">
                Revisa el enlace que te llegó al crear la cuenta.
              </Alerta>
            )}
          </TarjetaCuerpo>
        </Tarjeta>

        <Tarjeta>
          <TarjetaCuerpo className="gap-4">
            <h2 className="text-titulo-4 font-bold">Cambiar contraseña</h2>
            <p className="text-menor text-texto-suave">
              Al cambiarla se cierran las otras sesiones abiertas con esta cuenta.
            </p>
            <FormularioPassword perfil={perfil} />
          </TarjetaCuerpo>
        </Tarjeta>
      </div>
    </>
  );
}
