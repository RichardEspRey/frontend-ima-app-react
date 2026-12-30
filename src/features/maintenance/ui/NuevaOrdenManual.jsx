import { useState } from "react"
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "../../../shared/ui/piezas"
import { Add as AddIcon } from "../../../shared/ui/iconos"
import { UNIDAD } from "../../../entities/maintenance-point"
import { useCamionesActivosCompletos } from "../../../entities/truck"
import { useCajasActivasCompletas } from "../../../entities/trailer"
import { COLOR, DARK_BTN_SX, DIALOG_PAPER_SX, Pestanas, SECTION_LABEL_SX, notify } from "../../../shared/ui"
import { ConstructorOrden } from "./ConstructorOrden"

const LADOS = [
  { id: UNIDAD.CAMION, etiqueta: "Camión" },
  { id: UNIDAD.CAJA, etiqueta: "Caja" },
]

/**
 * El primer paso de una orden manual: a qué camión o caja se le hará el servicio.
 *
 * @param {object} props Propiedades del componente.
 * @param {Function} props.onCancelar Cerrar sin elegir.
 * @param {Function} props.onElegir Recibe la apertura para `ConstructorOrden`.
 * @returns {object} El diálogo renderizado.
 */
function ElegirUnidad({ onCancelar, onElegir }) {
  const [lado, setLado] = useState(UNIDAD.CAMION)
  const [unidadId, setUnidadId] = useState("")
  const { data: camiones } = useCamionesActivosCompletos()
  const { data: cajas } = useCajasActivasCompletas()

  const opciones = (
    lado === UNIDAD.CAJA
      ? (cajas ?? []).map((caja) => ({ valor: caja.caja_id, etiqueta: caja.no_caja }))
      : (camiones ?? []).map((camion) => ({ valor: camion.truck_id, etiqueta: camion.unidad }))
  ).sort((a, b) => String(a.etiqueta).localeCompare(String(b.etiqueta), "es", { numeric: true }))

  const continuar = () => {
    const elegida = opciones.find((opcion) => String(opcion.valor) === String(unidadId))
    onElegir({ manual: true, lado, unidadId, etiquetaUnidad: elegida?.etiqueta })
  }

  return (
    <Dialog open onClose={onCancelar} maxWidth="xs" fullWidth PaperProps={{ sx: DIALOG_PAPER_SX }}>
      <DialogTitle sx={{ pb: 1 }}>
        <Typography variant="overline" sx={SECTION_LABEL_SX}>
          Mantenimiento
        </Typography>
        <Typography variant="h6" fontWeight={650} color={COLOR.TINTA} sx={{ mt: 0.25 }}>
          Nueva orden de servicio
        </Typography>
        <Typography variant="body2" color={COLOR.APAGADO} sx={{ mt: 0.5 }}>
          Elige la unidad que recibirá el servicio.
        </Typography>
      </DialogTitle>

      <DialogContent dividers>
        <Stack spacing={2.5} sx={{ mt: 1 }}>
          <Pestanas
            valor={lado}
            onChange={(valor) => {
              setLado(valor)
              setUnidadId("")
            }}
            pestanas={LADOS}
          />
          <TextField
            select
            size="small"
            label={lado === UNIDAD.CAJA ? "Caja" : "Camión"}
            value={unidadId}
            onChange={(evento) => setUnidadId(evento.target.value)}
          >
            {opciones.map((opcion) => (
              <MenuItem key={opcion.valor} value={opcion.valor}>
                {opcion.etiqueta}
              </MenuItem>
            ))}
          </TextField>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onCancelar} color="inherit">
          Cancelar
        </Button>
        <Button variant="contained" onClick={continuar} disabled={!unidadId}>
          Continuar
        </Button>
      </DialogActions>
    </Dialog>
  )
}

/**
 * El botón que levanta una orden sin partir de una inspección ni de una pendiente.
 *
 * Usa el mismo constructor que las demás, así que lleva sus gastos y ofrece las
 * reparaciones que la unidad ya debía.
 *
 * @param {object} props Propiedades del componente.
 * @param {Function} [props.onCreada] Recibe el id de la orden nueva.
 * @returns {object} El botón con sus diálogos.
 */
export function NuevaOrdenManual({ onCreada }) {
  const [eligiendo, setEligiendo] = useState(false)
  const [apertura, setApertura] = useState(null)

  return (
    <>
      <Button variant="contained" startIcon={<AddIcon />} onClick={() => setEligiendo(true)} sx={DARK_BTN_SX}>
        Nueva orden de servicio
      </Button>

      {eligiendo ? (
        <ElegirUnidad
          onCancelar={() => setEligiendo(false)}
          onElegir={(elegida) => {
            setEligiendo(false)
            setApertura(elegida)
          }}
        />
      ) : null}

      {apertura ? (
        <ConstructorOrden
          apertura={apertura}
          onCerrar={() => setApertura(null)}
          onCreada={(idOrden, gastos) => {
            setApertura(null)
            onCreada?.(idOrden)
            notify.exito(
              gastos > 0
                ? `Se levantó la orden #${idOrden} y su gasto quedó en el Administrador de gastos.`
                : `Se levantó la orden #${idOrden}.`,
              "Orden creada",
            )
          }}
        />
      ) : null}
    </>
  )
}
