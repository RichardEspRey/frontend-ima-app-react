export const EXTENSIONES_EVIDENCIA = ['jpg', 'jpeg', 'png', 'webp', 'heic', 'pdf'];
export const ACEPTA_EVIDENCIA = '.jpg,.jpeg,.png,.webp,.heic,.pdf,image/*,application/pdf';
export const MAXIMO_MB_EVIDENCIA = 10;

export const extensionDe = (nombre) => {
  const partes = String(nombre || '').toLowerCase().split('.');
  return partes.length > 1 ? partes.pop() : '';
};

export const problemaDeArchivo = (archivo) => {
  if (!archivo) return 'No se eligió ningún archivo.';
  if (!EXTENSIONES_EVIDENCIA.includes(extensionDe(archivo.name))) {
    return `${archivo.name}: solo se aceptan fotos (JPG, PNG, WEBP, HEIC) o PDF.`;
  }
  if (archivo.size > MAXIMO_MB_EVIDENCIA * 1024 * 1024) {
    return `${archivo.name} pesa más de ${MAXIMO_MB_EVIDENCIA} MB.`;
  }
  return null;
};

export const separarArchivos = (archivos) =>
  Array.from(archivos || []).reduce(
    (acc, archivo) => {
      const problema = problemaDeArchivo(archivo);
      if (problema) acc.rechazados.push(problema);
      else acc.aceptados.push(archivo);
      return acc;
    },
    { aceptados: [], rechazados: [] }
  );

export const planDeEvidencias = ({ tickets = [], quitados = [], nuevos = [] }) => {
  const existentes = new Set(tickets.map((t) => String(t.id)));
  const borrar = [...new Set(quitados.map(String))].filter((id) => existentes.has(id));
  return {
    borrar,
    subir: nuevos.map((n) => n.archivo),
    quedan: tickets.length - borrar.length + nuevos.length,
    hayCambios: borrar.length > 0 || nuevos.length > 0,
  };
};

export const textoDeCambios = ({ borrar, subir }) => {
  const partes = [];
  if (subir.length) partes.push(`${subir.length} ${subir.length === 1 ? 'archivo nuevo' : 'archivos nuevos'}`);
  if (borrar.length) partes.push(`${borrar.length} ${borrar.length === 1 ? 'archivo quitado' : 'archivos quitados'}`);
  return partes.join(' y ');
};
