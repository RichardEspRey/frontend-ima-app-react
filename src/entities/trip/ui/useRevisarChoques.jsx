import { useCallback, useState } from 'react';
import { DialogoChoques } from './DialogoChoques';
import { obtenerViajePorId } from '../api/edicion';
import { etapasPorEliminar, fusionarViaje } from '../model/choques';
import { viajeAFormulario } from '../model/viajeFormulario';

/**
 * Revisa, justo antes de guardar, si otra persona cambió el viaje, y junta los cambios.
 *
 * `revisar` devuelve qué guardar —`{datos, etapas, eliminadas, conservados}`— o `null` si
 * la persona prefirió seguir editando. Después de preguntar vuelve a leer el viaje, por
 * si cambió mientras elegía. Falla si `estadoImpide(ahora, antes)` dice que ya no se
 * puede guardar.
 *
 * Entre la lectura y el guardado queda menos de un segundo sin cubrir: cerrarlo del todo
 * pide comparar la versión en `new_trips.php`.
 *
 * @returns {{revisar: Function, dialogo: object}} La revisión y la ventana que hay que pintar.
 */
export const useRevisarChoques = () => {
  const [pregunta, setPregunta] = useState(null);

  const preguntar = (choques) => new Promise((resolver) => { setPregunta({ choques, resolver }); });
  const responder = (elecciones) => {
    pregunta?.resolver(elecciones);
    setPregunta(null);
  };

  const revisar = useCallback(async ({ tripId, base, datos, etapas, nombrar, estadoImpide }) => {
    let elecciones = {};
    for (;;) {
      const actual = await obtenerViajePorId({ tripId, reciente: true });
      if (estadoImpide(actual.trip.status, base.trip.status)) {
        throw new Error(`El viaje cambió a ${actual.trip.status} mientras lo editabas y no se guardaron tus cambios. Ábrelo de nuevo para ver cómo quedó.`);
      }
      const opciones = { conTransnacional: 'is_transnational' in datos };
      const fusion = fusionarViaje({
        base: viajeAFormulario(base, opciones),
        mio: { datos, etapas },
        suyo: viajeAFormulario(actual, opciones),
        elecciones,
        nombrar,
      });
      if (fusion.choques.length === 0) {
        return { ...fusion, eliminadas: etapasPorEliminar(actual.etapas, fusion.etapas) };
      }
      const respuesta = await preguntar(fusion.choques);
      if (!respuesta) return null;
      elecciones = { ...elecciones, ...respuesta };
    }
  }, []);

  const dialogo = <DialogoChoques choques={pregunta?.choques} onGuardar={responder} onCancelar={() => responder(null)} />;
  return { revisar, dialogo };
};
