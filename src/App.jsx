import React, { useEffect, useRef, useState } from 'react';
import { ThemeProvider } from '@mui/material/styles';
import AppRouter from './navigation/AppRouter';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { LLAVE_TEMA, temaMui } from './styles/temaMui';
import { ProveedorTooltip } from './components/ui/tooltip';
import notiSound from '../src/assets/sounds/Update2.mp3';

// Contexto temporal para pasar si hay update
export const UpdateContext = React.createContext();

const App = () => {
  const [updateDisponible, setUpdateDisponible] = useState(false);
  const versionAvisada = useRef(null);

  useEffect(() => {
    if (!window?.electron?.onUpdateAvailable) return undefined;

    const baja = window.electron.onUpdateAvailable((datos) => {
        const version = datos?.version || 'nueva';
        setUpdateDisponible(true);
        if (versionAvisada.current === version) return;
        versionAvisada.current = version;

        toast.info(
          `Nueva versión${datos?.version ? ` ${datos.version}` : ''} disponible. Haz clic aquí para actualizar.`,
          {
            toastId: 'actualizacion-disponible',
            position: 'top-right',
            autoClose: false,
            closeOnClick: true,
            onClick: () => window.electron?.descargarUpdate?.(),
          }
        );

        const sonido = new Audio(notiSound);
        sonido.play().catch(() => {});
    });

    return typeof baja === 'function' ? baja : undefined;
  }, []);

  return (
    <ThemeProvider theme={temaMui} defaultMode="light" modeStorageKey={LLAVE_TEMA} disableTransitionOnChange>
    <ProveedorTooltip>
    <UpdateContext.Provider value={{ updateDisponible }}>
        <AppRouter />
        <ToastContainer position="top-right"
          autoClose={5000}
          hideProgressBar={false}
          newestOnTop={false}
          closeOnClick
          rtl={false}
          pauseOnFocusLoss={false}
          draggable={false}
          pauseOnHover
          theme="light"
           />
    </UpdateContext.Provider>
    </ProveedorTooltip>
    </ThemeProvider>
  );
};

export default App;
