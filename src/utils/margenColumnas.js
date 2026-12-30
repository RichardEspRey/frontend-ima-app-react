const NOMBRES_LARGOS = { TEXAS: 'TX', TAMAULIPAS: 'TAMPS' };

export const estadoDeDestino = (destino) => {
  const texto = String(destino || '').trim();
  if (!texto) return '';
  const partes = texto.includes(',') ? texto.split(',') : texto.split(/\s+/);
  const ultimo = partes[partes.length - 1].replace(/[.\s]/g, '').toUpperCase();
  if (NOMBRES_LARGOS[ultimo]) return NOMBRES_LARGOS[ultimo];
  if (!texto.includes(',') && ultimo.length > 5) return '';
  return ultimo;
};

export const datosGoingUp = (etapas = []) => {
  const etapa = etapas.find(e => e.travel_direction === 'Going Up');
  if (!etapa) return { broker: '', estado: '', destino: '' };
  return {
    broker: String(etapa.company_name || '').trim(),
    estado: estadoDeDestino(etapa.destination),
    destino: String(etapa.destination || '').trim(),
  };
};

export const millasPracticasTotales = (etapas = []) =>
  etapas.reduce((suma, e) => suma + (Number(e.millas_pcmiller_practicas) || 0), 0);

export const porMilla = (monto, millas) => (millas > 0 ? Number(monto || 0) / millas : null);

export const COLUMNAS_MONTO = ['total_rate', 'diesel', 'driver_pay', 'totalMargin'];

export const valorMostrado = (viaje, campo, enMillas) =>
  enMillas ? porMilla(viaje[campo], viaje.millasPracticas) : Number(viaje[campo] || 0);

export const ordenarViajes = (viajes, orden, enMillas) => {
  if (!orden?.campo) return viajes;
  const signo = orden.dir === 'asc' ? 1 : -1;
  return [...viajes].sort((a, b) => {
    const va = valorMostrado(a, orden.campo, enMillas);
    const vb = valorMostrado(b, orden.campo, enMillas);
    if (va === null && vb === null) return 0;
    if (va === null) return 1;
    if (vb === null) return -1;
    return (va - vb) * signo;
  });
};

export const siguienteOrden = (actual, campo) => {
  if (actual?.campo !== campo) return { campo, dir: 'desc' };
  if (actual.dir === 'desc') return { campo, dir: 'asc' };
  return { campo: null, dir: 'desc' };
};

export const opcionesUnicas = (viajes, campo) =>
  [...new Set(viajes.map(v => v[campo]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
