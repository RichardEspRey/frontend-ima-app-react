/**
 * Cada fuente de la app y las que tiene que tener al día el servidor para usar las suyas.
 *
 * @type {object}
 */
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

/**
 * Cuántas consultas seguidas pueden fallar antes de volver a calcular los avisos en la app.
 *
 * @type {number}
 */
export const FALLOS_PARA_DEJAR_DE_USARLO = 5;

/**
 * El estado antes de la primera respuesta. `categorias` en `null` quiere decir que el
 * servidor no está dando los avisos.
 *
 * @type {object}
 */
export const SIN_RESPUESTA = { listo: false, firma: '', categorias: null, fuentes: {}, fallos: 0 };

const mismasCategorias = (previas, nuevas) =>
  previas?.size === nuevas.length && nuevas.every((categoria) => previas.has(categoria));

/**
 * Aplica una respuesta de `getMisAvisos`.
 *
 * Conserva lo que no cambió (el estado entero o las categorías) para no volver a pintar ni
 * olvidar qué avisos ya se anunciaron.
 *
 * @param {object} previo El estado anterior.
 * @param {object} data La respuesta.
 * @returns {object} El estado nuevo; `fuentes` solo trae las que están al día.
 */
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

/**
 * Aplica una consulta fallida: aguanta fallos sueltos y, si se repiten, deja de usarlo.
 *
 * @param {object} previo El estado anterior.
 * @returns {object} El estado nuevo.
 */
export const conFallo = (previo) => {
  const fallos = previo.fallos + 1;
  if (previo.categorias && fallos < FALLOS_PARA_DEJAR_DE_USARLO) return { ...previo, fallos };
  return previo.listo && !previo.categorias ? previo : { ...SIN_RESPUESTA, listo: true, fallos };
};

/**
 * Cuántos avisos nuevos se anuncian uno por uno; más que eso, se anuncian en uno solo.
 *
 * @type {number}
 */
export const MAXIMO_DE_ANUNCIOS = 3;

/**
 * Los textos para anunciar una tanda de avisos nuevos.
 *
 * @param {Array.<object>} avisos Los avisos nuevos.
 * @returns {Array.<string>} Un texto por aviso, o uno solo si son muchos.
 */
export const textosDeAnuncio = (avisos) =>
  avisos.length > MAXIMO_DE_ANUNCIOS
    ? [`${avisos.length} avisos nuevos en la campana`]
    : avisos.map((a) => [a.titulo, a.subtitulo].filter(Boolean).join(' · '));
