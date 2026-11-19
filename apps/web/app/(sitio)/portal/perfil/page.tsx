import { ALCANCE_ROL, NOMBRE_ROL } from '@plataforma/types';
import { Alerta, Insignia, Tarjeta, TarjetaCuerpo } from '@plataforma/ui';
import { FormularioMisDatos, FormularioPassword } from '../../../../componentes/cuenta';
import { exigirPortal } from '../../../../lib/portal';

/**
 * Mi perfil, en el portal del estudiante.
 *
 * Se edita el nombre y la contrasena, con los mismos formularios del panel: es
 * la misma operacion y la API no distingue quien la pide, solo que haya sesion.
 *
 * El correo y el rol no se editan. El correo esta verificado y es con lo que se
 * ingresa; el rol lo asigna el programa. Mostrarlos de solo lectura es mas claro
 * que esconderlos: asi se sabe con que cuenta se esta.
 */
export default async function PaginaPerfilPortal() {
  const perfil = await exigirPortal();

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <Tarjeta>
        <TarjetaCuerpo className="gap-4">
          <h2 className="text-titulo-4 font-bold">Tus datos</h2>

          <dl className="flex flex-col gap-3">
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
              Revisa el enlace que te llegó al activar la cuenta.
            </Alerta>
          )}

          <FormularioMisDatos perfil={perfil} />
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
  );
}
