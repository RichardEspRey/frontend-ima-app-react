import { esCancelacion } from "../api/errors"
import { EstadoError } from "./EstadoError"
import { Box } from "./piezas"

/**
 * El renglón que avisa, encima de una tabla, que sus datos no llegaron.
 *
 * Existe para que una carga fallida no se lea como «no hay registros»: se queda a
 * la vista hasta que la siguiente carga sale bien y no borra lo que ya estaba.
 *
 * @param {object} props Propiedades del componente.
 * @param {*} props.error Lo que falló; sin error, o si solo se canceló, no se pinta nada.
 * @param {string} props.que Qué se estaba cargando, con artículo: «los gastos».
 * @param {boolean} [props.hayDatos=false] Si abajo quedan datos de una carga anterior.
 * @param {Function} [props.onReintentar] Vuelve a pedir los datos.
 * @returns {(object|null)} El aviso, o nada.
 *
 * @example
 * <AvisoCarga error={error} que="los gastos" hayDatos={gastos.length > 0} onReintentar={refetch} />
 */
export function AvisoCarga({ error, que, hayDatos = false, onReintentar }) {
  if (!error || esCancelacion(error)) return null
  return (
    <Box sx={{ mb: 2 }}>
      <EstadoError
        compacto
        error={error}
        mensaje={
          hayDatos
            ? `No se pudieron actualizar ${que}. Lo que ves puede estar atrasado.`
            : `No se pudieron cargar ${que}.`
        }
        onReintentar={onReintentar}
      />
    </Box>
  )
}

/**
 * Lo que dice una tabla vacía cuando está vacía porque la carga falló.
 *
 * @type {string}
 */
export const SIN_DATOS = "Sin datos por mostrar."
