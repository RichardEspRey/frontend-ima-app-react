import { STATUS_OPTIONS } from "./estatusCobro";

/**
 * Un importe en dólares.
 *
 * @param {(number|string)} v El importe.
 * @returns {string} El importe con formato.
 */
export const money = (v) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    currencyDisplay: "symbol",
  }).format(Number(v || 0));

/**
 * El estatus de cobro de un viaje según sus etapas.
 *
 * @param {Array} stages Las etapas.
 * @returns {{value: number, label: string, color: string}} El estatus más atrasado.
 */
export const getTripStatusSummary = (stages) => {
  if (!stages || stages.length === 0) {
    return { value: 3, label: "Completado", color: STATUS_OPTIONS[3].color };
  }
  const normalizedStages = stages.map((s) => ({
    ...s,
    status: s.status != null ? Number(s.status) : 0,
  }));

  if (normalizedStages.some((s) => s.status === 0 || s.status === 1)) {
    const redStatus = STATUS_OPTIONS.find((o) => o.value === 0);
    return { value: 0, label: redStatus.label, color: redStatus.color };
  }
  if (normalizedStages.some((s) => s.status === 2)) {
    const yellowStatus = STATUS_OPTIONS.find((o) => o.value === 2);
    return { value: 2, label: yellowStatus.label, color: yellowStatus.color };
  }
  const completedStatus = STATUS_OPTIONS.find((o) => o.value === 3);
  return {
    value: 3,
    label: completedStatus.label,
    color: completedStatus.color,
  };
};

/**
 * Cuántas etapas necesitan atención para cobrarse.
 *
 * @param {Array} stages Las etapas.
 * @returns {object} Cuántas hay en cada estatus: `0`, `1` y `2`.
 */
export const countCriticalStages = (stages) => {
  if (!stages || stages.length === 0) return { 0: 0, 1: 0, 2: 0 };
  return stages.reduce(
    (acc, s) => {
      const status = Number(s.status);
      if ([0, 1, 2].includes(status)) {
        acc[status] = (acc[status] || 0) + 1;
      }
      return acc;
    },
    { 0: 0, 1: 0, 2: 0 }
  );
};

/**
 * Qué le falta a una etapa para guardar su cobro.
 *
 * @param {object} stage La etapa.
 * @returns {Array.<string>} Los errores; vacío si está completa.
 */
export const validateStage = (stage) => {
  const errs = [];
  const metodo = (stage.payment_method ?? "").trim();
  const tarifaStr = String(stage.paid_rate ?? "").trim();
  const tarifaNum = Number(tarifaStr.replace(",", "."));

  if (!metodo) errs.push("Método de pago vacío");
  if (tarifaStr === "" || Number.isNaN(tarifaNum))
    errs.push("Tarifa pagada inválida");
  else if (tarifaNum <= 0) errs.push("Tarifa pagada debe ser > 0");
  if (
    stage.status === "" ||
    stage.status === null ||
    Number.isNaN(Number(stage.status))
  )
    errs.push("Status inválido");

  return errs;
};

/**
 * Una etapa como la espera el guardado de cobros.
 *
 * @param {object} stage La etapa.
 * @returns {object} Los campos que se mandan.
 */
export const buildPayloadItem = (stage) => {
  const tarifaStr = String(stage.paid_rate ?? "").trim();
  const tarifaNum = Number(tarifaStr.replace(",", "."));
  const item = {
    id: String(stage.trip_stage_id),
    metodo: (stage.payment_method ?? "").trim(),
    tarifa: Number.isFinite(tarifaNum) ? tarifaNum.toFixed(2) : "0.00",
    status: String(Number(stage.status)),
  };
  if (stage.fecha_pago && Number(stage.status) === 3) item.fecha_pago = stage.fecha_pago;
  return item;
};

/**
 * Las etapas que se editaron y falta guardar.
 *
 * @param {Array} trips Los viajes.
 * @returns {Array.<{tripId: number, stage: object}>} Las etapas editadas.
 */
export const collectDirtyStages = (trips) => {
  const dirty = [];
  for (const t of trips) {
    for (const s of t.stages) {
      if (s._dirty) dirty.push({ tripId: t.trip_id, stage: s });
    }
  }
  return dirty;
};
