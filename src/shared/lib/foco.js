/**
 * Para `onCloseAutoFocus` de un menú: no regresa el foco al botón si ya está en otro lado.
 *
 * El menú se quita al terminar su animación de cierre. Si la opción abrió una ventana, el
 * foco ya está en ella y regresarlo la dejaría sin teclado.
 *
 * @param {Event} evento El aviso de cierre.
 * @returns {void}
 */
export const conservarFoco = (evento) => {
  const activo = document.activeElement;
  if (activo && activo !== document.body) evento.preventDefault();
};
