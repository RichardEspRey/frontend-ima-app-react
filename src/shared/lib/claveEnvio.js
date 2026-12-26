/**
 * Una clave para que el servidor reconozca un guardado repetido.
 *
 * Se genera una vez por formulario y se manda igual en cada intento: si el primero sí
 * llegó y solo se perdió la respuesta, el servidor contesta con lo que ya guardó.
 *
 * @returns {string} La clave.
 */
export const nuevaClaveEnvio = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`
