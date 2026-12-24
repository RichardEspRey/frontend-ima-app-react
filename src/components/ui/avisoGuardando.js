import Swal from './dialogo';
import { textoDeSubida } from '../../utils/avanceDeSubida';

let barra = null;

const abrir = (titulo, contenido) => Swal.fire({
  title: titulo,
  html: contenido,
  allowOutsideClick: false,
  allowEscapeKey: false,
  showConfirmButton: false,
  didOpen: () => { if (contenido) Swal.hideLoading(); else Swal.showLoading(); },
});

const crearBarra = () => {
  const raiz = document.createElement('div');
  raiz.className = 'ImaLinearProgress-root';
  raiz.setAttribute('role', 'progressbar');
  raiz.setAttribute('aria-label', 'Avance de la subida');
  raiz.style.margin = '12px 0 4px';
  const relleno = document.createElement('span');
  relleno.className = 'ImaLinearProgress-bar';
  raiz.append(relleno);
  return raiz;
};

export const abrirGuardando = () => {
  barra = null;
  abrir('Guardando…');
};

export const avisarSubida = (estado) => {
  const titulo = textoDeSubida(estado);
  if (!barra?.isConnected) {
    barra = crearBarra();
    abrir(titulo, barra);
  }
  Swal.getTitle().textContent = titulo;
  barra.setAttribute('aria-valuenow', estado.porcentaje);
  barra.firstChild.style.width = `${estado.porcentaje}%`;
  if (estado.termino) Swal.showLoading();
};
