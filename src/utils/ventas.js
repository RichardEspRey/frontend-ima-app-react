const contiene = (valor, buscado) => String(valor || '').toLowerCase().includes(buscado);

const limpio = (texto) => String(texto || '').trim().toLowerCase();

const numero = (valor) => Number(String(valor ?? '').replace(',', '.')) || 0;

export const fechaDeFinalizacion = (etapa) => String(etapa?.fecha_inicio_cobro || '').slice(0, 10);

export const finalizacionDeViaje = (viaje) =>
  (viaje?.stages || []).map(fechaDeFinalizacion).filter(Boolean).sort().pop() || '';

export const fechaCorta = (fecha) => {
  const [anio, mes, dia] = String(fecha || '').split('-');
  return anio && mes && dia ? `${dia}/${mes}/${anio}` : '';
};

const enRango = (fecha, desde, hasta) => Boolean(fecha) && (!desde || fecha >= desde) && (!hasta || fecha <= hasta);

export const etapasQueCoinciden = (etapas, { compania, invoice, desde, hasta } = {}) => {
  const porCompania = limpio(compania);
  const porInvoice = limpio(invoice);
  const porFecha = Boolean(desde || hasta);
  return (etapas || []).filter(
    (etapa) =>
      (!porCompania || contiene(etapa.company_name, porCompania)) &&
      (!porInvoice || contiene(etapa.invoice_number, porInvoice)) &&
      (!porFecha || enRango(fechaDeFinalizacion(etapa), desde, hasta))
  );
};

export const recortarViaje = (viaje, filtros = {}) => {
  if (!limpio(filtros.compania) && !limpio(filtros.invoice) && !filtros.desde && !filtros.hasta) return viaje;

  const etapas = etapasQueCoinciden(viaje.stages, filtros);
  if (etapas.length === 0) return null;

  return {
    ...viaje,
    stages: etapas,
    stages_count: etapas.length,
    etapas_totales: (viaje.stages || []).length,
    total_tarifa: etapas.reduce((suma, etapa) => suma + numero(etapa.rate_tarifa), 0),
    total_pagada: etapas.reduce((suma, etapa) => suma + numero(etapa.paid_rate), 0),
  };
};

export const totalesDeVentas = (viajes) => ({
  viajes: viajes.length,
  etapas: viajes.reduce((suma, viaje) => suma + (viaje.stages || []).length, 0),
  tarifa: viajes.reduce((suma, viaje) => suma + numero(viaje.total_tarifa), 0),
  pagada: viajes.reduce((suma, viaje) => suma + numero(viaje.total_pagada), 0),
});

export const pideFechaDePago = (etapa, nuevoStatus) =>
  Number(etapa?.status_original) === 1 && Number(nuevoStatus) === 3;

export const hoyLocal = (ahora = new Date()) => {
  const dos = (n) => String(n).padStart(2, '0');
  return `${ahora.getFullYear()}-${dos(ahora.getMonth() + 1)}-${dos(ahora.getDate())}`;
};

export const fechaDePagoValida = (fecha, etapa, hoy = hoyLocal()) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha || '')) return 'Selecciona la fecha del pago';
  if (fecha > hoy) return 'La fecha del pago no puede ser futura';
  const inicio = fechaDeFinalizacion(etapa);
  if (inicio && fecha < inicio) return `La fecha del pago no puede ser anterior al cobro (${inicio})`;
  return null;
};

export const fechaPagoFinalLocal = (fecha, etapa) => {
  const hora = String(etapa?.fecha_inicio_cobro || '').slice(11, 19);
  return `${fecha} ${/^\d{2}:\d{2}:\d{2}$/.test(hora) ? hora : '12:00:00'}`;
};

export const tieneEstatus = (viaje, filtro) => {
  if (filtro === 'All' || filtro === '' || filtro == null) return true;
  return (viaje?.stages || []).some((etapa) => Number(etapa.status ?? 0) === Number(filtro));
};

export const diasEntre = (desde, hasta) => {
  const dia = (fecha) => {
    const [anio, mes, d] = String(fecha || '').slice(0, 10).split('-').map(Number);
    return anio && mes && d ? Date.UTC(anio, mes - 1, d) : null;
  };
  const inicio = dia(desde);
  const fin = dia(hasta);
  return inicio == null || fin == null ? null : Math.round((fin - inicio) / 86400000);
};
