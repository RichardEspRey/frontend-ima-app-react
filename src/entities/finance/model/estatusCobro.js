import { COLOR } from "../../../shared/ui/tokens"

export const PAYMENT_METHODS = ["RTS", "CHEQUE", "TRIUM PAY", "DEPOSITO"];

/**
 * Los estatus de cobro de una etapa. `color` pinta el punto y cambia con el modo claro
 * u oscuro; `solido` y `texto` son los de la insignia, iguales en los dos para que el
 * texto siempre se lea sobre su color.
 */
export const STATUS_OPTIONS = [
  { value: 3, label: "Pagada", color: COLOR.EXITO, solido: "#2e7d32", texto: "#ffffff" },
  { value: 2, label: "Cobrada, pendiente RTS", color: "var(--c-fdd835)", solido: "#fdd835", texto: "#332b00" },
  { value: 1, label: "Cobrada, pendiente de pago", color: COLOR.AVISO, solido: "#fb8c00", texto: "#2b1700" },
  { value: 0, label: "Pendiente de cobrar", color: COLOR.PELIGRO, solido: "#c62828", texto: "#ffffff" },
  { value: null, label: "Pendiente de cobrar", color: COLOR.PELIGRO, solido: "#c62828", texto: "#ffffff" },
];
