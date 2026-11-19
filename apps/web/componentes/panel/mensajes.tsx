import { Alerta } from '@plataforma/ui';
import type { EstadoPanel } from '../../acciones/estados';

/**
 * Resultado de un formulario del panel.
 *
 * Los errores llegan de la API ya en lenguaje de persona (los mensajes de los
 * DTO), asi que se muestran tal cual en vez de traducirlos otra vez aqui: una
 * segunda tabla de mensajes se desincronizaria con la primera.
 */
export function MensajesPanel({ estado }: { estado: EstadoPanel }) {
  if (estado.errores.length > 0) {
    return (
      <Alerta tono="atencion" titulo="No pudimos guardar">
        <ul className="flex flex-col gap-1">
          {estado.errores.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      </Alerta>
    );
  }

  if (estado.listo) {
    return <Alerta tono="exito">{estado.listo}</Alerta>;
  }

  return null;
}
