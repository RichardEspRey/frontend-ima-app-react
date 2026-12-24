import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './app/App';
import './index.css';
import { version } from '../package.json';
import { borrarCopias, depurarCopias, instalarAvance, instalarIdentidad, instalarVigilancia } from './shared/api';
import { ErrorBoundary } from './shared/ui';
import { configurarRecientes } from './shared/lib/recientes';
import { API_BASE } from './shared/config/env';
import { useAuthStore } from './entities/session';

instalarAvance();
instalarIdentidad({
  apiHost: API_BASE,
  app: `Desktop ${version}`,
  obtenerUsuario: () => useAuthStore.getState().user?.id,
});
instalarVigilancia(API_BASE, { obtenerUsuario: () => useAuthStore.getState().user?.id });
configurarRecientes({ obtenerUsuario: () => useAuthStore.getState().user?.id });
depurarCopias();
useAuthStore.subscribe((actual, anterior) => {
  if (anterior.user && !actual.user) borrarCopias();
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary general>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
