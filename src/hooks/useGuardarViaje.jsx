import Swal from '@/components/ui/dialogo';
import { avisarSubida } from '@/components/ui/avisoGuardando';
import { guardarViaje } from '../services/viajes';
import { olvidarEspera, ponerEnEspera } from '../services/viajesEnEspera';
import { resumenConservados } from '../utils/choquesViaje';
import { esFaltaDeConexion, mensajeDeError } from '../utils/errores';
import { useRevisarChoques } from './useRevisarChoques';

const avisarFallo = (error) => Swal.fire('No se pudo completar la operación', mensajeDeError(error), 'error');

export const useGuardarViaje = () => {
  const { revisar, dialogo } = useRevisarChoques();

  const dejarEnEspera = async (viaje, error) => {
    try {
      await ponerEnEspera(viaje);
    } catch (fallo) {
      console.error('No se pudo dejar el viaje en espera:', fallo);
      avisarFallo(error);
      return false;
    }
    Swal.fire(
      'Viaje en espera de conexión',
      'Tus cambios y archivos quedaron guardados en esta computadora. Se enviarán solos cuando vuelva la conexión, con la app abierta y tu sesión iniciada.',
      'info'
    );
    return true;
  };

  const guardar = async ({ op, tripId, base, datos, etapas, nombrar }) => {
    const titulo = `Viaje ${datos.trip_number || tripId}`;
    try {
      const revision = await revisar({ op, tripId, base, datos, etapas, nombrar });
      if (!revision) return false;
      const { mensaje, invoicesPendientes, sinRed } = await guardarViaje({ op, tripId, ...revision, alSubir: avisarSubida });
      await olvidarEspera(tripId).catch(() => {});
      if (invoicesPendientes && sinRed) {
        return await dejarEnEspera({ op, tripId, titulo, invoices: invoicesPendientes }, new Error('El viaje se guardó, pero los números de invoice no.'));
      }
      if (invoicesPendientes) {
        Swal.fire('Invoices sin guardar', 'El viaje se guardó, pero los números de invoice no. Abre el viaje y guárdalo de nuevo.', 'warning');
      } else {
        Swal.fire('Cambios guardados', resumenConservados(revision.conservados) || mensaje, 'success');
      }
      return true;
    } catch (error) {
      if (esFaltaDeConexion(error)) return dejarEnEspera({ op, tripId, titulo, base, datos, etapas }, error);
      avisarFallo(error);
      return false;
    }
  };

  return { guardar, dialogo };
};
