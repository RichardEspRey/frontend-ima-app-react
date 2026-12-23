import React, { useEffect, useRef } from 'react';
import { useAuthStore } from './store/useAuthStore';
import AppRouter from './navigation/AppRouter';
import { ejecutarActualizacion, useActualizacion } from './utils/actualizacion';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useTema } from './styles/temaActivo';
import { ProveedorTooltip } from './components/ui/tooltip';
import notiSound from '../src/assets/sounds/Update2.mp3';

const App = () => {
  const { fase, version } = useActualizacion();
  const numero = /^\d/.test(version ?? '') ? ` ${version}` : '';
  const esquema = useTema((e) => e.esquema);
  const versionAvisada = useRef(null);
  const usuarioId = useAuthStore((e) => e.user?.id);

  useEffect(() => { window.electron?.zoomDeUsuario?.(usuarioId ?? null); }, [usuarioId]);

  useEffect(() => {
    if (fase !== 'disponible' || versionAvisada.current === version) return;
    versionAvisada.current = version;

    toast.info(
      `Nueva versión${numero} disponible. Haz clic aquí para actualizar.`,
      {
        toastId: 'actualizacion-disponible',
        position: 'bottom-right',
        autoClose: false,
        closeOnClick: true,
        onClick: () => ejecutarActualizacion('descargar'),
      }
    );

    const sonido = new Audio(notiSound);
    sonido.play().catch(() => {});
  }, [fase, version, numero]);

  useEffect(() => {
    if (fase === 'descargando') toast.dismiss('actualizacion-disponible');
  }, [fase]);

  return (
    <ProveedorTooltip>
        <AppRouter />
        <ToastContainer position="bottom-right"
          autoClose={5000}
          hideProgressBar={false}
          newestOnTop={false}
          closeOnClick
          rtl={false}
          pauseOnFocusLoss={false}
          draggable={false}
          pauseOnHover
          theme={esquema}
           />
    </ProveedorTooltip>
  );
};

export default App;
