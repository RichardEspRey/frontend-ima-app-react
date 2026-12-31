export const PAYMENT_METHODS = ["RTS", "CHEQUE", "TRIUM PAY", "DEPOSITO"];

export const STATUS_OPTIONS = [
  { value: 3, label: "Pagada", color: "var(--c-2e7d32)", forma: 'listo' },
  { value: 2, label: "Cobrada, pendiente RTS", color: "var(--c-fdd835)", forma: 'casi' },
  { value: 1, label: "Cobrada, pendiente de pago", color: "var(--c-fb8c00)", forma: 'mitad' },
  { value: 0, label: "Pendiente de cobrar", color: "var(--c-d32f2f)", forma: 'espera', tono: 'rojo' },
  { value: null, label: "Pendiente de cobrar", color: "var(--c-d32f2f)", forma: 'espera', tono: 'rojo' },
];
