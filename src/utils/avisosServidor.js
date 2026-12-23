export const FUENTES_DEL_SERVIDOR = {
  diesel: ['diesel'],
  safety: ['safety'],
  documentos: ['documentos'],
  mantenimiento: ['mantenimiento'],
  programacion: ['programacion'],
  despacho: ['despacho', 'documentos-viaje'],
  comentarios: ['comentarios'],
  'sin-diesel': ['sin-diesel'],
  'solicitudes-gastos': ['solicitudes-gastos'],
  'mis-solicitudes-gastos': ['mis-solicitudes-gastos'],
};

export const FALLOS_PARA_DEJAR_DE_USARLO = 5;

export const SIN_RESPUESTA = { listo: false, firma: '', categorias: null, fuentes: {}, fallos: 0 };

const mismasCategorias = (previas, nuevas) =>
  previas?.size === nuevas.length && nuevas.every((categoria) => previas.has(categoria));

export const conRespuesta = (previo, data) => {
  if (data.sin_cambios && previo.categorias) return previo.fallos === 0 ? previo : { ...previo, fallos: 0 };
  const alDia = new Set(data.al_dia);
  const fuentes = Object.fromEntries(
    Object.entries(FUENTES_DEL_SERVIDOR)
      .filter(([, partes]) => partes.every((parte) => alDia.has(parte)))
      .map(([fuente, partes]) => [fuente, data.avisos.filter((aviso) => partes.includes(aviso.fuente))])
  );
  const categorias = mismasCategorias(previo.categorias, data.categorias) ? previo.categorias : new Set(data.categorias);
  return { listo: true, firma: data.firma, categorias, fuentes, fallos: 0 };
};

export const conFallo = (previo) => {
  const fallos = previo.fallos + 1;
  if (previo.categorias && fallos < FALLOS_PARA_DEJAR_DE_USARLO) return { ...previo, fallos };
  return previo.listo && !previo.categorias ? previo : { ...SIN_RESPUESTA, listo: true, fallos };
};

export const MAXIMO_DE_ANUNCIOS = 3;

export const textosDeAnuncio = (avisos) =>
  avisos.length > MAXIMO_DE_ANUNCIOS
    ? [`${avisos.length} avisos nuevos en la campana`]
    : avisos.map((a) => [a.titulo, a.subtitulo].filter(Boolean).join(' · '));
