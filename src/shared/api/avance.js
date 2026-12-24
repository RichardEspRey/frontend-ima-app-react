const archivosDe = (cuerpo) => [...cuerpo.values()].filter((valor) => valor instanceof Blob).map((archivo) => archivo.size)

/**
 * Cuánto va de una subida, en documentos y en porcentaje.
 *
 * Todo viaja en una sola petición, así que el documento en curso sale de comparar los bytes
 * enviados con el tamaño de cada archivo. Lo que no es archivo se cuenta como si fuera
 * primero: así nunca se adelanta.
 *
 * @param {Array.<number>} tamanos Bytes de cada archivo, en el orden en que se envían.
 * @param {number} cargado Bytes ya enviados.
 * @param {number} total Bytes de toda la petición.
 * @returns {{numero: number, total: number, porcentaje: number, termino: boolean}} El documento
 *   en curso, cuántos son, el porcentaje, y si ya salió todo.
 */
export const estadoDeSubida = (tamanos, cargado, total) => {
  const enTotal = tamanos.length
  if (total > 0 && cargado >= total) return { numero: enTotal, total: enTotal, porcentaje: 100, termino: true }
  const deArchivos = tamanos.reduce((suma, tamano) => suma + tamano, 0)
  let restante = cargado - Math.max(0, total - deArchivos)
  let completos = 0
  while (completos < enTotal - 1 && restante >= tamanos[completos]) {
    restante -= tamanos[completos]
    completos += 1
  }
  const porcentaje = total > 0 ? Math.min(99, Math.floor((cargado / total) * 100)) : 0
  return { numero: completos + 1, total: enTotal, porcentaje, termino: false }
}

/**
 * Lo que se le dice a la persona durante la subida.
 *
 * @param {object} estado Lo que da {@link estadoDeSubida}.
 * @param {number} estado.numero El documento en curso.
 * @param {number} estado.total Cuántos son.
 * @param {boolean} estado.termino Si ya salió todo y falta que conteste el servidor.
 * @returns {string} El texto.
 */
export const textoDeSubida = ({ numero, total, termino }) => {
  if (termino) return "Guardando…"
  return total === 1 ? "Subiendo documento…" : `Subiendo ${numero} de ${total} documentos`
}

/**
 * Prepara el seguimiento de un envío para agregarlo a las opciones de `fetch`.
 *
 * Sin archivos, o sin a quién avisar, no agrega nada y la petición sale como siempre.
 *
 * @param {FormData} cuerpo Lo que se va a enviar.
 * @param {Function} [avisar] Recibe el estado al empezar y cada vez que cambia.
 * @returns {{alAvanzar: (Function|undefined)}} Las opciones extra.
 */
export const seguirSubida = (cuerpo, avisar) => {
  const tamanos = avisar ? archivosDe(cuerpo) : []
  if (tamanos.length === 0) return {}
  let anterior = estadoDeSubida(tamanos, 0, 0)
  avisar(anterior)
  return {
    alAvanzar: (cargado, total) => {
      const estado = estadoDeSubida(tamanos, cargado, total)
      if (Object.keys(estado).every((clave) => estado[clave] === anterior[clave])) return
      anterior = estado
      avisar(estado)
    },
  }
}

const SIN_CUERPO = new Set([204, 205, 304])

/**
 * Un envío que reporta cuánto va, cosa que `fetch` no sabe hacer.
 *
 * Responde y falla igual que `fetch`, para que las capas de encima no noten la diferencia.
 *
 * @param {string} url A dónde va.
 * @param {object} opciones Las de `fetch`, más el aviso.
 * @param {string} [opciones.method] Método HTTP.
 * @param {*} opciones.body El cuerpo.
 * @param {AbortSignal} [opciones.signal] Señal de cancelación.
 * @param {Function} opciones.alAvanzar Recibe los bytes enviados y el total.
 * @returns {Promise.<Response>} La respuesta.
 */
export const enviarConAvance = (url, { method = "POST", body, signal, alAvanzar }) =>
  new Promise((resolver, rechazar) => {
    if (signal?.aborted) {
      rechazar(signal.reason)
      return
    }
    const peticion = new XMLHttpRequest()
    const cancelar = () => peticion.abort()
    const terminar = (accion) => {
      signal?.removeEventListener("abort", cancelar)
      accion()
    }
    const fallar = () => terminar(() => rechazar(new TypeError("Failed to fetch")))

    peticion.upload.onprogress = (e) => { if (e.lengthComputable) alAvanzar(e.loaded, e.total); }
    peticion.onload = () => terminar(() => {
      const cuerpo = SIN_CUERPO.has(peticion.status) ? null : peticion.responseText
      resolver(new Response(cuerpo, { status: peticion.status, statusText: peticion.statusText }))
    })
    peticion.onerror = fallar
    peticion.ontimeout = fallar
    peticion.onabort = () => terminar(() => rechazar(signal?.reason ?? new DOMException("La petición se canceló", "AbortError")))
    signal?.addEventListener("abort", cancelar, { once: true })
    peticion.open(method, url)
    peticion.send(body)
  })

/**
 * Hace que `window.fetch` entienda la opción `alAvanzar`.
 *
 * Se instala antes que la identidad y la vigilancia, para que ambas también cubran estos envíos.
 *
 * @returns {void}
 */
export const instalarAvance = () => {
  if (window.fetch.__conAvance) return
  const original = window.fetch.bind(window)
  const conAvance = (url, opciones) => (opciones?.alAvanzar ? enviarConAvance(url, opciones) : original(url, opciones))
  conAvance.__conAvance = true
  window.fetch = conAvance
}
