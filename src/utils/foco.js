export const conservarFoco = (evento) => {
  const activo = document.activeElement;
  if (activo && activo !== document.body) evento.preventDefault();
};
