import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { hoyLocal } from "../../../shared/lib/formato"
import { conCambio } from "../model/llanta"
import { unidadesDeEjemplo } from "./ejemplo"

/**
 * Llave de caché de las unidades con sus llantas.
 *
 * @type {Array.<string>}
 */
export const LLAVE_LLANTAS = ["llantas"]

/**
 * Si lo que entrega este módulo es inventado.
 *
 * La pantalla lo usa para decirlo. Pasa a `false` cuando las dos funciones de abajo
 * hablen con la API.
 *
 * @type {boolean}
 */
export const SON_DATOS_DE_EJEMPLO = true

/**
 * Las unidades con la fecha y las millas de cada llanta.
 *
 * Todavía no hay endpoint: entrega datos de ejemplo.
 *
 * @returns {Promise.<Array.<object>>} Las unidades.
 */
export async function obtenerUnidadesConLlantas() {
  return unidadesDeEjemplo()
}

/**
 * Registra que se cambiaron unas llantas de una unidad.
 *
 * Todavía no hay endpoint: devuelve la unidad ya cambiada, pero **no guarda nada**.
 *
 * @param {object} datos Datos del cambio.
 * @param {object} datos.unidad La unidad.
 * @param {Array.<number>} datos.posiciones Las posiciones que se cambiaron.
 * @returns {Promise.<object>} La unidad con el cambio aplicado.
 */
export async function registrarCambioDeLlantas({ unidad, posiciones }) {
  return conCambio(unidad, posiciones, hoyLocal())
}

/**
 * Las unidades con sus llantas.
 *
 * Mientras son de ejemplo no se vuelven a pedir solas: borrarían de la pantalla el
 * cambio que se acaba de probar.
 *
 * @returns {object} El resultado de `useQuery`.
 */
export function useUnidadesConLlantas() {
  return useQuery({
    queryKey: LLAVE_LLANTAS,
    queryFn: obtenerUnidadesConLlantas,
    staleTime: SON_DATOS_DE_EJEMPLO ? Infinity : undefined,
  })
}

/**
 * Registra un cambio y deja la unidad al día en la lista.
 *
 * @returns {object} El resultado de `useMutation`.
 */
export function useRegistrarCambioDeLlantas() {
  const cliente = useQueryClient()

  return useMutation({
    mutationFn: registrarCambioDeLlantas,
    onSuccess: (actualizada) =>
      cliente.setQueryData(LLAVE_LLANTAS, (unidades = []) =>
        unidades.map((unidad) => (unidad.id === actualizada.id ? actualizada : unidad)),
      ),
  })
}
