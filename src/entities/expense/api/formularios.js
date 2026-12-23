import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { CONSULTA_DE_EDITOR, esRechazoDeApi, post } from "../../../shared/api"
import { CAMPO_RESPUESTA, descriptorDe } from "../model/tipos"

/**
 * Llave de caché del resumen por viaje de un tipo.
 *
 * @param {string} tipo Un valor de `TIPO_REGISTRO`.
 * @returns {Array} La llave para `useQuery`.
 */
export const llaveResumen = (tipo) => ["formularios", tipo, "resumen"]

/**
 * Llave de caché de los registros de un viaje.
 *
 * @param {string} tipo Un valor de `TIPO_REGISTRO`.
 * @param {string} tripId Viaje a consultar.
 * @returns {Array} La llave para `useQuery`.
 */
export const llaveRegistros = (tipo, tripId) => ["formularios", tipo, "registros", tripId]

/**
 * Llave de caché de un registro suelto.
 *
 * @param {string} tipo Un valor de `TIPO_REGISTRO`.
 * @param {string} id Registro a consultar.
 * @returns {Array} La llave para `useQuery`.
 */
export const llaveRegistro = (tipo, id) => ["formularios", tipo, "registro", id]

/**
 * Saca la lista de una respuesta de `formularios.php`.
 *
 * @param {object} cuerpo La respuesta.
 * @param {string} campo Un valor de `CAMPO_RESPUESTA`.
 * @returns {Array} La lista, o `[]` si no vino.
 */
const listaDe = (cuerpo, campo) => (Array.isArray(cuerpo?.[campo]) ? cuerpo[campo] : [])

/**
 * El resumen por viaje: cuánto lleva cada uno y de cuándo es lo último.
 *
 * @endpoint POST formularios.php · op=getAll_gastos | getAll_diesel
 * @param {object} parametros Datos de la consulta.
 * @param {string} parametros.tipo Un valor de `TIPO_REGISTRO`.
 * @param {AbortSignal} [parametros.signal] Señal de cancelación.
 * @returns {Promise.<Array>} Un renglón por viaje.
 * @throws {ApiError} Si la petición falla.
 */
export async function obtenerResumen({ tipo, signal }) {
  const { endpoint, ops } = descriptorDe(tipo)
  const cuerpo = await post(endpoint, ops.resumen, {}, { signal })
  return listaDe(cuerpo, CAMPO_RESPUESTA.LISTA)
}

/**
 * Los registros de un viaje.
 *
 * Para un viaje sin registros la API responde `status: 'error'`, igual que si algo
 * hubiera fallado. Aquí eso es una lista vacía; los fallos de red o de servidor sí se lanzan.
 *
 * @endpoint POST formularios.php · op=get_registers_gasto | get_registers_diesel
 * @param {object} parametros Datos de la consulta.
 * @param {string} parametros.tipo Un valor de `TIPO_REGISTRO`.
 * @param {string} parametros.tripId Viaje a consultar.
 * @param {AbortSignal} [parametros.signal] Señal de cancelación.
 * @returns {Promise.<Array>} Los registros del viaje.
 * @throws {ApiError} Si la petición falla.
 */
export async function obtenerRegistros({ tipo, tripId, signal }) {
  const { endpoint, ops } = descriptorDe(tipo)
  try {
    const cuerpo = await post(endpoint, ops.registros, { trip_id: tripId }, { signal })
    return listaDe(cuerpo, CAMPO_RESPUESTA.LISTA)
  } catch (error) {
    if (esRechazoDeApi(error)) return []
    throw error
  }
}

/**
 * Un registro suelto, el que se va a editar.
 *
 * La API lo devuelve dentro de un arreglo de un solo elemento, en un campo
 * llamado `row`.
 *
 * @endpoint POST formularios.php · op=get_gasto | get_diesel
 * @param {object} parametros Datos de la consulta.
 * @param {string} parametros.tipo Un valor de `TIPO_REGISTRO`.
 * @param {string} parametros.id Registro a consultar.
 * @param {string} parametros.tripId Viaje al que pertenece.
 * @param {AbortSignal} [parametros.signal] Señal de cancelación.
 * @returns {Promise.<object>} El registro.
 * @throws {Error} Si el registro no existe.
 * @throws {ApiError} Si la petición falla.
 */
export async function obtenerRegistro({ tipo, id, tripId, signal }) {
  const { endpoint, ops } = descriptorDe(tipo)
  const cuerpo = await post(endpoint, ops.uno, { id, trip_id: tripId }, { signal })
  const [registro] = listaDe(cuerpo, CAMPO_RESPUESTA.REGISTRO)

  if (!registro) throw new Error("El registro no existe o ya se eliminó.")
  return registro
}

/**
 * Los tickets escaneados de un registro.
 *
 * Es la única operación del endpoint que devuelve la lista en `data`.
 *
 * @endpoint POST formularios.php · op=getTickets
 * @param {object} parametros Datos de la consulta.
 * @param {string} parametros.tipo Un valor de `TIPO_REGISTRO`.
 * @param {string} parametros.id Registro del que son los tickets.
 * @param {string} parametros.tripId Viaje al que pertenece.
 * @param {AbortSignal} [parametros.signal] Señal de cancelación.
 * @returns {Promise.<Array>} Los tickets, o `[]` si no hay.
 * @throws {ApiError} Si la petición falla.
 */
export async function obtenerTickets({ tipo, id, tripId, signal }) {
  const { endpoint } = descriptorDe(tipo)
  const cuerpo = await post(endpoint, "getTickets", { id, trip_id: tripId, opcion: tipo }, { signal })
  return listaDe(cuerpo, CAMPO_RESPUESTA.TICKETS)
}

/**
 * Cómo llama `formularios.php` a cada tipo en `tickets` y `delete_ticket`: los tickets de
 * diesel van a `diesel_tickets` y los de gastos a `gastos_viaje_tickets`.
 *
 * @readonly
 */
const TIPO_EVIDENCIA = { diesel: "diesel", gasto: "gastos" }

/**
 * Sube archivos de evidencia a un registro.
 *
 * Los archivos van como `documento[0]`, `documento[1]`…, que PHP lee como la lista
 * `$_FILES['documento']`, igual que `documento[]`.
 *
 * @endpoint POST formularios.php · op=tickets
 * @param {object} parametros Datos de la subida.
 * @param {string} parametros.tipo Un valor de `TIPO_REGISTRO`.
 * @param {string} parametros.id Registro al que pertenecen.
 * @param {string} parametros.tripId Viaje del registro.
 * @param {Array.<File>} parametros.archivos Los archivos.
 * @returns {Promise.<void>} Termina cuando el servidor los guardó.
 * @throws {ApiError} Si la API rechaza la subida.
 */
export async function subirEvidencias({ tipo, id, tripId, archivos }) {
  if (!archivos.length) return
  const { endpoint } = descriptorDe(tipo)
  await post(endpoint, "tickets", {
    tipo_gasto: TIPO_EVIDENCIA[tipo],
    trip_id: tripId,
    id_register: id,
    ...Object.fromEntries(archivos.map((archivo, i) => [`documento[${i}]`, archivo])),
  })
}

/**
 * Quita tickets de un registro: borra la fila y el archivo del servidor.
 *
 * @endpoint POST formularios.php · op=delete_ticket
 * @param {object} parametros Datos del borrado.
 * @param {string} parametros.tipo Un valor de `TIPO_REGISTRO`.
 * @param {string} parametros.tripId Viaje del registro.
 * @param {Array.<string>} parametros.ids Los tickets a quitar.
 * @returns {Promise.<void>} Termina cuando el servidor los quitó.
 * @throws {Error} Si la API falla o alguno no se pudo quitar.
 */
export async function quitarEvidencias({ tipo, tripId, ids }) {
  if (!ids.length) return
  const { endpoint } = descriptorDe(tipo)
  const cuerpo = await post(endpoint, "delete_ticket", {
    tipo_gasto: TIPO_EVIDENCIA[tipo],
    trip_id: tripId,
    ...Object.fromEntries(ids.map((id, i) => [`id[${i}]`, id])),
  })
  const fallidos = (cuerpo?.data ?? []).filter((r) => !r.dbDeleted)
  if (fallidos.length) throw new Error(`No se pudieron quitar ${fallidos.length} de ${ids.length} archivos.`)
}

/**
 * Aplica un plan de evidencia: primero sube lo nuevo y después quita lo marcado, para no
 * dejar el registro sin evidencia si la subida falla.
 *
 * @param {object} parametros Datos del cambio.
 * @param {string} parametros.tipo Un valor de `TIPO_REGISTRO`.
 * @param {string} parametros.id Registro.
 * @param {string} parametros.tripId Viaje del registro.
 * @param {{subir: Array.<File>, borrar: Array.<string>}} parametros.plan El plan de `planDeEvidencias`.
 * @returns {Promise.<void>} Termina cuando se aplicaron los dos pasos.
 * @throws {Error} Si algún paso falla.
 */
export async function aplicarCambiosDeEvidencia({ tipo, id, tripId, plan }) {
  await subirEvidencias({ tipo, id, tripId, archivos: plan.subir })
  await quitarEvidencias({ tipo, tripId, ids: plan.borrar })
}

/**
 * Guarda los cambios de un registro.
 *
 * @endpoint POST formularios.php · op=edit_gasto | edit_diesel
 * @param {object} parametros Datos del guardado.
 * @param {string} parametros.tipo Un valor de `TIPO_REGISTRO`.
 * @param {object} parametros.registro Los campos del formulario.
 * @returns {Promise.<object>} La respuesta de la API.
 * @throws {ApiError} Si la API rechaza el guardado.
 */
export function guardarRegistro({ tipo, registro }) {
  const { endpoint, ops } = descriptorDe(tipo)
  return post(endpoint, ops.editar, registro)
}

/**
 * Elimina un registro.
 *
 * @endpoint POST formularios.php · op=delete_gasto | delete_diesel
 * @param {object} parametros Datos del borrado.
 * @param {string} parametros.tipo Un valor de `TIPO_REGISTRO`.
 * @param {string} parametros.id Registro a borrar.
 * @param {string} [parametros.tripId] Viaje al que pertenece.
 * @returns {Promise.<object>} La respuesta de la API.
 * @throws {ApiError} Si la API rechaza el borrado.
 */
export function eliminarRegistro({ tipo, id, tripId }) {
  const { endpoint, ops } = descriptorDe(tipo)
  return post(endpoint, ops.eliminar, { id, trip_id: tripId })
}

/**
 * Da de alta una carga de diesel capturada a mano.
 *
 * Solo el diesel lo admite: los gastos se capturan desde la aplicación móvil.
 *
 * @endpoint POST formularios.php · op=add_manual_diesel
 * @param {object} parametros Datos del alta.
 * @param {string} parametros.tipo Un valor de `TIPO_REGISTRO`.
 * @param {object} parametros.registro Los campos de la carga.
 * @returns {Promise.<object>} La respuesta de la API.
 * @throws {Error} Si el tipo no admite altas manuales.
 * @throws {ApiError} Si la API rechaza el alta.
 */
export function crearRegistroManual({ tipo, registro }) {
  const { endpoint, ops } = descriptorDe(tipo)
  if (!ops.alta) throw new Error(`El tipo ${tipo} no admite alta manual.`)
  return post(endpoint, ops.alta, registro)
}

/**
 * Elige si Margen toma el Fleet One de una carga o su Total.
 *
 * @endpoint POST formularios.php · op=set_diesel_usar_fleetone
 * @param {object} parametros Datos del cambio.
 * @param {string} parametros.tipo Un valor de `TIPO_REGISTRO`.
 * @param {string} parametros.id Registro a cambiar.
 * @param {boolean} parametros.usarFleetone `true` para Fleet One, `false` para el Total.
 * @param {string} [parametros.actualizadoPor] Quién lo movió.
 * @returns {Promise.<object>} La respuesta de la API.
 * @throws {Error} Si el tipo no tiene esta opción.
 * @throws {ApiError} Si la API rechaza el cambio.
 */
export function cambiarFuenteMargen({ tipo, id, usarFleetone, actualizadoPor }) {
  const { endpoint, ops } = descriptorDe(tipo)
  if (!ops.fuenteMargen) throw new Error(`El tipo ${tipo} no elige fuente para Margen.`)
  return post(endpoint, ops.fuenteMargen, {
    id,
    usar_fleetone: usarFleetone ? "1" : "0",
    actualizado_por: actualizadoPor,
  })
}

/**
 * El resumen por viaje de un tipo.
 *
 * @param {string} tipo Un valor de `TIPO_REGISTRO`.
 * @returns {object} El resultado de `useQuery`.
 */
export function useResumen(tipo) {
  return useQuery({
    queryKey: llaveResumen(tipo),
    queryFn: ({ signal }) => obtenerResumen({ tipo, signal }),
  })
}

/**
 * Los registros de un viaje. No consulta hasta tener el viaje.
 *
 * @param {string} tipo Un valor de `TIPO_REGISTRO`.
 * @param {string} tripId Viaje a consultar.
 * @returns {object} El resultado de `useQuery`.
 */
export function useRegistros(tipo, tripId) {
  return useQuery({
    queryKey: llaveRegistros(tipo, tripId),
    enabled: Boolean(tripId),
    queryFn: ({ signal }) => obtenerRegistros({ tipo, tripId, signal }),
  })
}

/**
 * Un registro suelto. No consulta hasta tener el id.
 *
 * @param {string} tipo Un valor de `TIPO_REGISTRO`.
 * @param {string} id Registro a consultar.
 * @param {string} tripId Viaje al que pertenece.
 * @returns {object} El resultado de `useQuery`.
 */
export function useRegistro(tipo, id, tripId) {
  return useQuery({
    queryKey: llaveRegistro(tipo, id),
    enabled: Boolean(id),
    queryFn: ({ signal }) => obtenerRegistro({ tipo, id, tripId, signal }),
    ...CONSULTA_DE_EDITOR,
  })
}

/**
 * Los tickets de un registro. No consulta hasta tener el id.
 *
 * @param {string} tipo Un valor de `TIPO_REGISTRO`.
 * @param {string} id Registro del que son.
 * @param {string} tripId Viaje al que pertenece.
 * @returns {object} El resultado de `useQuery`.
 */
export function useTickets(tipo, id, tripId) {
  return useQuery({
    queryKey: [...llaveRegistro(tipo, id), "tickets"],
    enabled: Boolean(id),
    queryFn: ({ signal }) => obtenerTickets({ tipo, id, tripId, signal }),
  })
}

/**
 * Crea la mutación de un tipo, refrescando todo lo suyo al terminar.
 *
 * @param {string} tipo Un valor de `TIPO_REGISTRO`.
 * @param {Function} accion La función que hace la llamada.
 * @returns {object} El resultado de `useMutation`.
 */
function useMutacionRegistro(tipo, accion) {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: (datos) => accion({ tipo, ...datos }),
    onSuccess: () => cliente.invalidateQueries({ queryKey: ["formularios", tipo] }),
  })
}

/**
 * Guarda un registro.
 *
 * @param {string} tipo Un valor de `TIPO_REGISTRO`.
 * @returns {object} El resultado de `useMutation`.
 */
export const useGuardarRegistro = (tipo) => useMutacionRegistro(tipo, guardarRegistro)

/**
 * Elimina un registro.
 *
 * @param {string} tipo Un valor de `TIPO_REGISTRO`.
 * @returns {object} El resultado de `useMutation`.
 */
export const useEliminarRegistro = (tipo) => useMutacionRegistro(tipo, eliminarRegistro)

/**
 * Cambia la fuente de Margen de una carga. El switch se mueve al instante y
 * regresa a como estaba si la API lo rechaza.
 *
 * @param {string} tipo Un valor de `TIPO_REGISTRO`.
 * @param {string} tripId Viaje cuyos registros se muestran.
 * @returns {object} El resultado de `useMutation`.
 */
export function useCambiarFuenteMargen(tipo, tripId) {
  const cliente = useQueryClient()
  const llave = llaveRegistros(tipo, tripId)

  return useMutation({
    mutationFn: (datos) => cambiarFuenteMargen({ tipo, ...datos }),
    onMutate: async ({ id, usarFleetone }) => {
      await cliente.cancelQueries({ queryKey: llave })
      const anterior = cliente.getQueryData(llave)
      cliente.setQueryData(llave, (registros = []) =>
        registros.map((registro) =>
          String(registro.id) === String(id)
            ? { ...registro, usar_fleetone: usarFleetone ? 1 : 0 }
            : registro
        )
      )
      return { anterior }
    },
    onError: (_fallo, _datos, contexto) => cliente.setQueryData(llave, contexto?.anterior),
    onSettled: () => cliente.invalidateQueries({ queryKey: llave }),
  })
}

/**
 * Da de alta una carga manual.
 *
 * @param {string} tipo Un valor de `TIPO_REGISTRO`.
 * @returns {object} El resultado de `useMutation`.
 */
export const useCrearRegistroManual = (tipo) => useMutacionRegistro(tipo, crearRegistroManual)
