import { useCallback, useState } from 'react';
import { DialogoChoques } from '../components/DialogoChoques';
import { obtenerViaje } from '../services/viajes';
import { etapasPorEliminar, fusionarViaje } from '../utils/choquesViaje';
import { viajeAFormulario } from '../utils/viajeFormulario';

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
      const actual = await obtenerViaje(tripId, { reciente: true });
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
