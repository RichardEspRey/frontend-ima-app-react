import { Alert, Box, Paper } from "../../../shared/ui/piezas"

import { VARIANTES_FORMULARIO } from "../model/variantes"
import { FormularioViaje } from "./formulario/FormularioViaje"
import { PAIS } from "../../../entities/dispatch"
import { Pestanas } from "../../../shared/ui"

/**
 * Las pestañas de formulario de un viaje, según el país.
 *
 * México solo tiene viaje normal; Estados Unidos añade el cruce fronterizo como
 * primera pestaña. La numeración depende de eso, y estaba resuelta de dos formas
 * distintas en crear y en editar: aquí vive una sola.
 *
 * @param {object} props Propiedades del componente.
 * @param {string} props.pais País base del viaje.
 * @param {number} props.pestana Índice de la pestaña activa.
 * @param {Function} props.onPestanaChange Recibe el índice elegido.
 * @param {object} props.propsFormulario Lo que se pasa al formulario que se dibuje.
 * @param {Function} [props.onDocumentoDeCruce] Recibe cada documento que se sube en un cruce.
 * @returns {object} Las pestañas y el formulario activo.
 */
export function FormulariosViaje({ pais, pestana, onPestanaChange, propsFormulario, onDocumentoDeCruce }) {
  if (!pais) return <Alert severity="info">Selecciona un país para comenzar.</Alert>

  const { key: version, ...resto } = propsFormulario
  const variante =
    pais === PAIS.MEXICO
      ? pestana === 0 && VARIANTES_FORMULARIO.NORMAL_MX
      : pais === PAIS.USA && [VARIANTES_FORMULARIO.CRUCE, VARIANTES_FORMULARIO.NORMAL_USA][pestana]

  return (
    <Box>
      <Paper sx={{ mb: 3 }}>
        <Pestanas
          valor={pestana}
          onChange={onPestanaChange}
          pestanas={[
            ...(pais === PAIS.USA ? [{ etiqueta: 'Cruce fronterizo (Transfer)' }] : []),
            { etiqueta: 'Viaje normal (carretera)' },
          ]}
        />
      </Paper>

      {variante && (
        <FormularioViaje
          key={`${variante.clave}-${version}`}
          {...resto}
          variante={variante}
          onDocumentoSubido={variante.esCruce ? onDocumentoDeCruce : undefined}
        />
      )}
    </Box>
  )
}
