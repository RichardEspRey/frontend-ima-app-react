import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ENDPOINTS, postExito, postLista } from "../../../shared/api"

/**
 * Llave de caché de las unidades con sus llantas.
 *
 * @type {Array.<string>}
 */
export const LLAVE_LLANTAS = ["llantas"]

/**
 * Los camiones y las cajas, con la fecha, las millas y la marca de cada llanta.
 *
 * @endpoint POST llantas.php · op=get_llantas
 * @returns {Promise.<Array.<object>>} Las unidades.
 * @throws {ApiError} Si la petición falla.
 */
export async function obtenerUnidadesConLlantas() {
  const porTipo = await Promise.all(
    ["camion", "caja"].map((tipo) => postLista(ENDPOINTS.llantas, "get_llantas", { payload: { tipo_unidad: tipo } })),
  )
  return porTipo.flat()
}

/**
 * Registra que se cambió una llanta, un yoyo o un eje.
 *
 * @endpoint POST llantas.php · op=registrar_cambio
 * @param {object} datos Datos del cambio.
 * @param {object} datos.unidad La unidad.
 * @param {string} datos.tipoCambio El `valor` de uno de `TIPOS_CAMBIO`.
 * @param {Array.<number>} datos.posiciones Las posiciones que se cambiaron.
 * @param {string} datos.fecha Día del cambio, `AAAA-MM-DD`.
 * @param {string} datos.marca La marca de las llantas nuevas.
 * @param {string} datos.proveedor Quién las vendió.
 * @param {string} [datos.comentarios] Notas.
 * @param {(string|number)} [datos.usuarioId] Quién lo registró.
 * @returns {Promise.<object>} La respuesta de la API.
 * @throws {ApiError} Si la API rechaza la operación.
 */
export function registrarCambioDeLlantas({ unidad, tipoCambio, posiciones, fecha, marca, proveedor, comentarios, usuarioId }) {
  return postExito(ENDPOINTS.llantas, "registrar_cambio", {
    tipo_unidad: unidad.tipo,
    unidad_id: unidad.unidad_id,
    tipo_cambio: tipoCambio,
    posiciones: JSON.stringify(posiciones),
    fecha_cambio: fecha,
    marca,
    proveedor,
    comentarios,
    usuario_id: usuarioId,
  })
}

/**
 * Las unidades con sus llantas.
 *
 * @returns {object} El resultado de `useQuery`.
 */
export function useUnidadesConLlantas() {
  return useQuery({ queryKey: LLAVE_LLANTAS, queryFn: obtenerUnidadesConLlantas })
}

/**
 * Registra un cambio y vuelve a pedir la lista: las millas las calcula el servidor.
 *
 * @returns {object} El resultado de `useMutation`.
 */
export function useRegistrarCambioDeLlantas() {
  const cliente = useQueryClient()

  return useMutation({
    mutationFn: registrarCambioDeLlantas,
    onSuccess: () => cliente.invalidateQueries({ queryKey: LLAVE_LLANTAS }),
  })
}
