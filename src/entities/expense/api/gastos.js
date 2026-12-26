import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ENDPOINTS, FRESCURA_CATALOGO_MS, post, postExito, postLista } from "../../../shared/api"
import { TIMEOUT_ENVIO_MS } from "../../../shared/config/env"

/**
 * Llave de caché de la lista de gastos generales.
 *
 * @type {Array}
 */
export const LLAVE_GASTOS = ["gastos"]

/**
 * Llave de caché de un gasto suelto.
 *
 * @param {string} idGasto Gasto a consultar.
 * @returns {Array} La llave para `useQuery`.
 */
export const llaveGasto = (idGasto) => ["gastos", idGasto]

/**
 * Todos los gastos generales, con sus renglones y sus tickets.
 *
 * La API los devuelve completos de una vez —1 638 al escribir esto—, así que
 * filtrar y ordenar se hace en el navegador y no hay ida y vuelta por página.
 *
 * @endpoint POST save_expense.php · op=getAllGastos
 * @param {object} [opciones] Ajustes de la petición.
 * @param {AbortSignal} [opciones.signal] Señal de cancelación.
 * @returns {Promise.<Array>} Los gastos, o `[]` si no hay.
 * @throws {ApiError} Si la petición falla.
 */
export function obtenerGastos(opciones = {}) {
  return postLista(ENDPOINTS.gastos, "getAllGastos", { signal: opciones.signal })
}

/**
 * Un gasto con todo su detalle, el que se va a editar.
 *
 * @endpoint POST save_expense.php · op=getGastoById
 * @param {object} parametros Datos de la consulta.
 * @param {string} parametros.idGasto Gasto a consultar.
 * @param {AbortSignal} [parametros.signal] Señal de cancelación.
 * @returns {Promise.<object>} El gasto.
 * @throws {Error} Si el gasto no existe.
 * @throws {ApiError} Si la petición falla.
 */
export async function obtenerGasto({ idGasto, signal }) {
  const cuerpo = await post(ENDPOINTS.gastos, "getGastoById", { id_gasto: idGasto }, { signal })
  if (!cuerpo?.data) throw new Error("El gasto no existe o ya se eliminó.")
  return cuerpo.data
}

/**
 * Da de alta un gasto con sus renglones y sus archivos.
 *
 * @endpoint POST save_expense.php · op=Alta
 * @param {object} gasto Los campos del formulario, ya listos para la API.
 * @returns {Promise.<object>} La respuesta de la API.
 * @throws {ApiError} Si la API rechaza el alta.
 */
export function crearGasto(gasto) {
  return post(ENDPOINTS.gastos, "Alta", gasto)
}

/**
 * Guarda los cambios de un gasto.
 *
 * @endpoint POST save_expense.php · op=updateExpense
 * @param {object} gasto Los campos del formulario, con su `id_gasto`.
 * @returns {Promise.<object>} La respuesta de la API.
 * @throws {ApiError} Si la API rechaza el guardado.
 */
export function actualizarGasto(gasto) {
  return postExito(ENDPOINTS.gastos, "updateExpense", gasto, { timeoutMs: TIMEOUT_ENVIO_MS })
}

/**
 * Pide uno de los catálogos del formulario de gastos.
 *
 * Los cuatro viven en el mismo endpoint y devuelven `{value, label}`, así que
 * comparten una sola función.
 *
 * @endpoint POST save_expense.php
 * @param {string} op La operación del catálogo.
 * @param {object} [opciones] Ajustes de la petición.
 * @param {AbortSignal} [opciones.signal] Señal de cancelación.
 * @returns {Promise.<Array>} El catálogo, o `[]` si no vino.
 * @throws {ApiError} Si la petición falla.
 */
export const obtenerCatalogo = (op, opciones = {}) =>
  postLista(ENDPOINTS.gastos, op, { signal: opciones.signal })

/**
 * Los cuatro catálogos que alimentan el formulario de gastos.
 *
 * @readonly
 * @enum {string}
 */
export const CATALOGO_GASTOS = {
  TIPOS: "getExpenseTypes",
  CATEGORIAS: "getCategories",
  SUBCATEGORIAS: "getAllSubcategories",
  INVENTARIO: "getAllInventoryItems",
}

/**
 * Elimina un gasto. En la base es un borrado lógico (`deleted_at`) y se revierte el stock
 * que haya sumado al inventario.
 *
 * @endpoint POST save_expense.php · op=deleteExpense
 * @param {object} parametros Datos del borrado.
 * @param {string} parametros.idGasto Gasto a eliminar.
 * @param {string} parametros.idUsuario Quién lo elimina.
 * @returns {Promise.<object>} La respuesta de la API.
 * @throws {ApiError} Si la API rechaza el borrado.
 */
export function borrarGasto({ idGasto, idUsuario }) {
  return post(ENDPOINTS.gastos, "deleteExpense", { id_gasto: idGasto, id_usuario: idUsuario ?? "" })
}

/**
 * Todos los gastos generales.
 *
 * @returns {object} El resultado de `useQuery`.
 */
export function useGastos() {
  return useQuery({
    queryKey: LLAVE_GASTOS,
    queryFn: ({ signal }) => obtenerGastos({ signal }),
  })
}

/**
 * Uno de los catálogos del formulario.
 *
 * Es un catálogo: se cachea {@link FRESCURA_CATALOGO_MS} y se comparte, así que
 * el modal de alta y la barra de filtros lo piden una sola vez entre los dos.
 *
 * @param {string} op Un valor de `CATALOGO_GASTOS`.
 * @returns {object} El resultado de `useQuery`.
 */
export function useCatalogoGastos(op) {
  return useQuery({
    queryKey: ["gastos", "catalogo", op],
    queryFn: ({ signal }) => obtenerCatalogo(op, { signal }),
    staleTime: FRESCURA_CATALOGO_MS,
  })
}

/**
 * Da de alta un gasto y refresca la lista.
 *
 * @returns {object} El resultado de `useMutation`.
 */
export function useCrearGasto() {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: crearGasto,
    onSuccess: () => cliente.invalidateQueries({ queryKey: LLAVE_GASTOS }),
  })
}

/**
 * Captura un gasto con sus renglones, sus facturas y la foto del ticket.
 *
 * @endpoint POST save_expense.php · op=Alta
 * @param {object} datos Datos del gasto.
 * @param {object} datos.generales Fechas, país, moneda y totales.
 * @param {Array} datos.renglones Los conceptos.
 * @param {Array.<File>} datos.facturas Las facturas en PDF.
 * @param {(File|null)} datos.ticket La foto del ticket.
 * @param {boolean} [datos.omitirInventario] Si ningún renglón alimenta el inventario.
 * @param {string} [datos.claveEnvio] La clave del formulario, para que un reintento no lo duplique.
 * @returns {Promise.<object>} La respuesta de la API.
 * @throws {ApiError} Si la API rechaza el alta.
 */
export function capturarGasto({ generales, renglones, facturas, ticket, omitirInventario, claveEnvio }) {
  return postExito(
    ENDPOINTS.gastos,
    "Alta",
    {
      generalData: generales,
      detailsData: renglones,
      ...Object.fromEntries(facturas.map((archivo, i) => [`factura_pdf_file[${i}]`, archivo])),
      ticket_jpg_file: ticket,
      omitir_inventario: omitirInventario ? true : undefined,
      clave_envio: claveEnvio,
    },
    { timeoutMs: TIMEOUT_ENVIO_MS },
  )
}
