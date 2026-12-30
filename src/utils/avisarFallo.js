import { toast } from 'react-toastify';
import { mensajeDeError, seDebeAvisar } from './errores';

export const avisarFallo = (titulo, error) => {
  console.error(titulo, error);
  if (!seDebeAvisar(error)) return;
  const motivo = mensajeDeError(error, '');
  toast.error(motivo ? `${titulo}. ${motivo}` : `${titulo}.`, { toastId: titulo });
};

export const instalarErroresGlobales = () => {
  const alRechazar = (evento) => avisarFallo('Una acción no se completó', evento.reason);
  const alFallar = (evento) => {
    if (evento.error) avisarFallo('Una acción no se completó', evento.error);
  };
  window.addEventListener('unhandledrejection', alRechazar);
  window.addEventListener('error', alFallar);
  return () => {
    window.removeEventListener('unhandledrejection', alRechazar);
    window.removeEventListener('error', alFallar);
  };
};
