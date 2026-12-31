import { useCallback, useState } from 'react';
import { DialogoChoques } from '../components/DialogoChoques';
import { juntarConServidor } from '../services/viajesEnEspera';

export const useRevisarChoques = () => {
  const [pregunta, setPregunta] = useState(null);

  const preguntar = (choques) => new Promise((resolver) => { setPregunta({ choques, resolver }); });
  const responder = (elecciones) => {
    pregunta?.resolver(elecciones);
    setPregunta(null);
  };

  const revisar = useCallback(async ({ tripId, base, datos, etapas, nombrar, op }) => {
    let elecciones = {};
    for (;;) {
      const fusion = await juntarConServidor({ op, tripId, base, datos, etapas, elecciones, nombrar });
      if (fusion.choques.length === 0) return fusion;
      const respuesta = await preguntar(fusion.choques);
      if (!respuesta) return null;
      elecciones = { ...elecciones, ...respuesta };
    }
  }, []);

  const dialogo = <DialogoChoques choques={pregunta?.choques} onGuardar={responder} onCancelar={() => responder(null)} />;
  return { revisar, dialogo };
};
