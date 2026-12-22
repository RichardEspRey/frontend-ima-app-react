import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './app/App';
import './index.css';
import { version } from '../package.json';
import { instalarIdentidad, instalarVigilancia } from './shared/api';
import { ErrorBoundary } from './shared/ui';
import { API_BASE } from './shared/config/env';
import { useAuthStore } from './entities/session';

instalarIdentidad({
  apiHost: API_BASE,
  app: `Desktop ${version}`,
  obtenerUsuario: () => useAuthStore.getState().user?.id,
});
instalarVigilancia(API_BASE);

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary general>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
