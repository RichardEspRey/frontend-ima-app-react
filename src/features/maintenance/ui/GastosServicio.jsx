import { Button, Stack, Typography } from "../../../shared/ui/piezas"
import { Add as AddIcon } from "../../../shared/ui/iconos"
import { SECTION_LABEL_SX } from "../../../shared/ui"
import { ListaViva } from "../../../shared/ui/ListaViva"
import { gastoEnBlanco } from "../model/orden"
import { GastoServicio } from "./GastoServicio"

/**
 * Los gastos que se capturan dentro de un servicio, al armar una orden o al editarla.
 *
 * @param {object} props Propiedades del componente.
 * @param {Array.<object>} props.gastos Los gastos capturados.
 * @param {string} props.fecha La fecha inicial de cada gasto nuevo.
 * @param {Array.<object>} props.categorias Las categorías de mantenimiento.
 * @param {Function} props.onCambiar Recibe la lista completa ya actualizada.
 * @param {string} [props.etiqueta] El título de la sección.
 * @returns {object} La sección renderizada.
 */
export function GastosServicio({ gastos, fecha, categorias, onCambiar, etiqueta = "Gastos" }) {
  return (
    <>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
        <Typography variant="overline" sx={SECTION_LABEL_SX}>
          {etiqueta}
        </Typography>
        <Button
          size="small"
          startIcon={<AddIcon />}
          sx={{ textTransform: "none" }}
          onClick={() => onCambiar([...gastos, gastoEnBlanco(fecha)])}
        >
          Agregar gasto
        </Button>
      </Stack>

      <ListaViva>
        {gastos.map((gasto, i) => (
          <GastoServicio
            key={gasto.clave}
            gasto={gasto}
            indice={i}
            categorias={categorias}
            onCambiar={(actualizado) => onCambiar(gastos.map((otro, j) => (j === i ? actualizado : otro)))}
            onEliminar={() => onCambiar(gastos.filter((_, j) => j !== i))}
          />
        ))}
      </ListaViva>
    </>
  )
}
