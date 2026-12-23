import { useCallback, useState } from 'react';
import { DialogoChoques } from './DialogoChoques';
import { juntarConServidor } from '../api/espera';

/**
 * Revisa, justo antes de guardar, si otra persona cambió el viaje, y junta los cambios.
 *
 * `revisar` devuelve qué guardar —`{datos, etapas, eliminadas, conservados}`— o `null` si
 * la persona prefirió seguir editando. Después de preguntar vuelve a leer el viaje, por
 * si cambió mientras elegía. Falla si el viaje cambió de estado y ya no se puede guardar.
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
