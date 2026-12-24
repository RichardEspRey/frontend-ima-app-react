const NOMBRES = { 'application/pdf': 'PDF', 'image/jpeg': 'JPG', 'image/png': 'PNG', 'image/*': 'de imagen' };

const tiposDe = (accept) => accept.split(',').map((tipo) => tipo.trim().toLowerCase()).filter(Boolean);

export const archivoPermitido = (archivo, accept) => tiposDe(accept).some((tipo) => {
  if (tipo === '*/*') return true;
  if (tipo.endsWith('/*')) return archivo.type.startsWith(tipo.slice(0, -1));
  if (tipo.startsWith('.')) return archivo.name.toLowerCase().endsWith(tipo);
  return tipo === archivo.type;
});

export const tiposLegibles = (accept) => {
  const nombres = [...new Set(tiposDe(accept).map((tipo) => NOMBRES[tipo] ?? tipo.replace(/^\.|^.*\//, '').toUpperCase()))];
  return new Intl.ListFormat('es', { type: 'disjunction' }).format(nombres);
};

export const pesoLegible = (bytes) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);
