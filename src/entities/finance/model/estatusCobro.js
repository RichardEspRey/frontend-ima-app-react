import { COLOR } from "../../../shared/ui/tokens"

export const PAYMENT_METHODS = ["RTS", "CHEQUE", "TRIUM PAY", "DEPOSITO"];

/**
 * Los estatus de cobro de una etapa. `color` pinta el punto y cambia con el modo claro
 * u oscuro; `forma` y `tono` son el dibujo con que lo pinta `Estado`.
 */
export const STATUS_OPTIONS = [
  { value: 3, label: "Pagada", color: COLOR.EXITO, forma: "listo" },
  { value: 2, label: "Cobrada, pendiente RTS", color: "var(--c-fdd835)", forma: "casi" },
  { value: 1, label: "Cobrada, pendiente de pago", color: COLOR.AVISO, forma: "mitad" },
  { value: 0, label: "Pendiente de cobrar", color: COLOR.PELIGRO, forma: "espera", tono: "rojo" },
  { value: null, label: "Pendiente de cobrar", color: COLOR.PELIGRO, forma: "espera", tono: "rojo" },
];
