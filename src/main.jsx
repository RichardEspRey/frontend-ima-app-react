import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { version } from '../package.json';
import { useAuthStore } from './store/useAuthStore';
import { instalarIdentidad } from './utils/identidadPeticiones';
import { instalarVigilancia } from './utils/conexion';
import { borrarCopias, depurarCopias } from './utils/copias';
import { olvidarListas } from './utils/listasGuardadas';
import { instalarAvance } from './utils/avanceDeSubida';
import { configurarRecientes } from './utils/recientes';
import { instalarErroresGlobales } from './utils/avisarFallo';
import ErrorBoundary from './components/ErrorBoundary';

instalarAvance();
instalarIdentidad({
  apiHost: import.meta.env.VITE_API_HOST,
  app: `Desktop ${version}`,
  obtenerUsuario: () => useAuthStore.getState().user?.id,
});
instalarVigilancia(import.meta.env.VITE_API_HOST, { obtenerUsuario: () => useAuthStore.getState().user?.id });
configurarRecientes({ obtenerUsuario: () => useAuthStore.getState().user?.id });
depurarCopias();
useAuthStore.subscribe((actual, anterior) => {
  if (anterior.user && !actual.user) borrarCopias();
  if (anterior.user?.id !== actual.user?.id) olvidarListas();
});
instalarErroresGlobales();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary general>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
