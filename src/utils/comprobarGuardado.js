const MENSAJE_GENERAL = 'La operación no se pudo completar.';
const MENSAJE_ILEGIBLE = 'El servidor respondió algo que no se entiende. Revisa si se guardó antes de repetirlo.';

const leerJson = (texto) => {
  const candidatos = [texto, texto.match(/\{[\s\S]*\}/)?.[0]].filter(Boolean);
  for (const candidato of candidatos) {
    try {
      return JSON.parse(candidato);
    } catch {
      continue;
    }
  }
  return null;
};

export const comprobarGuardado = async (res) => {
  const datos = leerJson(await res.text());
  const rechazado = ['error', 'fail'].includes(datos?.status) || datos?.success === false;

  if (rechazado) throw new Error(datos.message || MENSAJE_GENERAL);
  if (!res.ok) throw new Error(datos?.message || `El servidor respondió con un error (${res.status}).`);
  if (!datos) throw new Error(MENSAJE_ILEGIBLE);
  return datos;
};
