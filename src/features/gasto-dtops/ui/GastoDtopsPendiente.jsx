import { ModalGastoDtops } from "./ModalGastoDtops"

/**
 * La ventana para registrar el gasto de un DTOPS recién subido, si hay uno.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.gasto Lo que entrega `useGastoDtopsPendiente`.
 * @returns {(object|null)} La ventana, o nada si no hay gasto por registrar.
 */
export function GastoDtopsPendiente({ gasto }) {
  if (!gasto.pendiente) return null
  const { archivo, viaje, yaExistia } = gasto.pendiente
  return <ModalGastoDtops abierto onCerrar={gasto.cerrar} archivo={archivo} viaje={viaje} yaExistia={yaExistia} />
}
