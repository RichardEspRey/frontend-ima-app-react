import React from 'react';
import { version } from '../../package.json';
import { useAuthStore } from '../store/useAuthStore';
import { crearReporte } from '../utils/errores';
import PantallaDeError from './PantallaDeError';

const FALTA_ARCHIVO = /dynamically imported module|importing a module script|unable to preload/i;

const pantallaActual = () => window.location.hash.replace(/^#/, '');

export default class ErrorBoundary extends React.Component {
  state = { error: null, componentes: '', clave: this.props.clave, intentos: 0 };

  static getDerivedStateFromError(error) {
    return { error };
  }

  static getDerivedStateFromProps(props, estado) {
    if (props.clave === estado.clave) return null;
    return { error: null, componentes: '', clave: props.clave, intentos: 0 };
  }

  componentDidCatch(error, info) {
    console.error('Fallo al mostrar la pantalla:', error, info?.componentStack);
    this.setState({ componentes: info?.componentStack ?? '' });
  }

  reintentar = () => this.setState(({ intentos }) => ({ error: null, componentes: '', intentos: intentos + 1 }));

  irAlInicio = () => {
    window.location.hash = '#/home';
    if (this.props.general) window.location.reload();
    else this.reintentar();
  };

  render() {
    const { error, componentes, intentos } = this.state;
    const { children, general, oculto } = this.props;

    if (!error) return children;
    if (oculto) return null;

    const recarga = general || FALTA_ARCHIVO.test(error?.message ?? '');
    const reporte = crearReporte({
      error,
      componentes,
      version,
      pantalla: pantallaActual(),
      usuario: useAuthStore.getState().user?.id,
    });

    return (
      <PantallaDeError
        titulo={general ? 'La aplicación dejó de responder' : 'No se pudo mostrar esta pantalla'}
        mensaje={
          intentos > 0
            ? 'El problema continúa. Copia el reporte y envíalo a soporte.'
            : 'Si tenías cambios sin guardar en esta pantalla, vuelve a capturarlos. Lo ya guardado no se afectó.'
        }
        reporte={reporte}
        textoReintentar={recarga ? 'Recargar la aplicación' : 'Reintentar'}
        onReintentar={recarga ? () => window.location.reload() : this.reintentar}
        onInicio={this.irAlInicio}
        pantallaCompleta={general}
      />
    );
  }
}
