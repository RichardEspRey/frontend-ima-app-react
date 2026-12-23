export const PAYMENT_METHODS = ["RTS", "CHEQUE", "TRIUM PAY", "DEPOSITO"];

export const STATUS_OPTIONS = [
  { value: 3, label: "Pagada", color: "var(--c-2e7d32)", solido: "#2e7d32", texto: "#ffffff" },
  { value: 2, label: "Cobrada, pendiente RTS", color: "var(--c-fdd835)", solido: "#fdd835", texto: "#332b00" },
  { value: 1, label: "Cobrada, pendiente de pago", color: "var(--c-fb8c00)", solido: "#fb8c00", texto: "#2b1700" },
  { value: 0, label: "Pendiente de cobrar", color: "var(--c-d32f2f)", solido: "#c62828", texto: "#ffffff" },
  { value: null, label: "Pendiente de cobrar", color: "var(--c-d32f2f)", solido: "#c62828", texto: "#ffffff" },
];
