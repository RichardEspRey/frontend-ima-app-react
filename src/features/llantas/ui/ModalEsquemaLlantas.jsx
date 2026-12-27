import { useState } from "react"

import { ESQUEMAS } from "../../../entities/tire"
import { contar } from "../../../shared/lib/plural"
import {
  COLOR, DARK_BTN_SX, DIALOG_ACTIONS_SX, DIALOG_CONTENT_SX, DIALOG_PAPER_SX, DIALOG_TITLE_SX, GHOST_BTN_SX, ICON_BTN_SX, notify,
} from "../../../shared/ui"
import { Close as CloseIcon, SwapHoriz as SwapHorizIcon } from "../../../shared/ui/iconos"
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Stack, Typography } from "../../../shared/ui/piezas"
import { EsquemaLlantas } from "./EsquemaLlantas"

const Contenido = ({ unidad, guardando, ejemplo, onCerrar, onRegistrar }) => {
  const [modoCambio, setModoCambio] = useState(false)
  const [seleccion, setSeleccion] = useState([])

  const alternar = (p) => setSeleccion((s) => (s.includes(p) ? s.filter((x) => x !== p) : [...s, p].sort((a, b) => a - b)))

  const terminar = () => {
    setModoCambio(false)
    setSeleccion([])
  }

  const confirmar = async () => {
    const acepto = await notify.confirmar({
      titulo: "¿Registrar cambio de llantas?",
      mensaje: `Unidad ${unidad.unidad}: ${seleccion.map((p) => `L${p}`).join(", ")}. Las millas quedan en cero y la fecha en hoy.${ejemplo ? " Es un ejemplo: no se guardará." : ""}`,
      confirmar: "Registrar",
      peligroso: false,
    })
    if (acepto && await onRegistrar(unidad, seleccion)) terminar()
  }

  return (
    <>
      <DialogTitle sx={DIALOG_TITLE_SX}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Box>
            <Typography variant="h6" component="span" fontWeight={650} color={COLOR.TINTA}>{ESQUEMAS[unidad.tipo].nombre} {unidad.unidad}</Typography>
            <Typography variant="body2" color={COLOR.TEXTO_SUAVE}>{ejemplo ? "Esquema de llantas con datos de ejemplo" : "Esquema de llantas"}</Typography>
          </Box>
          <IconButton aria-label="Cerrar" onClick={onCerrar} disabled={guardando} size="small" sx={ICON_BTN_SX}><CloseIcon fontSize="small" /></IconButton>
        </Stack>
      </DialogTitle>

      <DialogContent sx={{ ...DIALOG_CONTENT_SX, overflowX: "auto" }}>
        <EsquemaLlantas unidad={unidad} modoCambio={modoCambio && !guardando} seleccion={seleccion} onAlternar={alternar} />
      </DialogContent>

      <DialogActions sx={{ ...DIALOG_ACTIONS_SX, justifyContent: "space-between" }}>
        <Typography role="status" sx={{ fontSize: "0.8125rem", color: COLOR.TEXTO_SUAVE }}>
          {modoCambio && (seleccion.length > 0 ? contar(seleccion.length, "llanta seleccionada", "llantas seleccionadas") : "Marca las llantas que se cambiaron")}
        </Typography>
        {modoCambio ? (
          <Stack direction="row" spacing={1}>
            <Button variant="outlined" onClick={terminar} disabled={guardando} sx={GHOST_BTN_SX}>Cancelar</Button>
            <Button variant="contained" onClick={confirmar} loading={guardando} textoCargando="Registrando…" disabled={seleccion.length === 0} sx={DARK_BTN_SX}>
              Registrar cambio
            </Button>
          </Stack>
        ) : (
          <Button variant="contained" startIcon={<SwapHorizIcon />} onClick={() => setModoCambio(true)} sx={DARK_BTN_SX}>Cambiar llantas</Button>
        )}
      </DialogActions>
    </>
  )
}

/**
 * La ventana con el esquema de una unidad, desde donde se registra un cambio.
 *
 * @param {object} props Propiedades del componente.
 * @param {(object|null)} props.unidad La unidad a mostrar; sin ella la ventana está cerrada.
 * @param {boolean} props.guardando Si hay un registro en curso; no deja cerrar.
 * @param {boolean} props.ejemplo Si los datos son de ejemplo, para decirlo.
 * @param {Function} props.onCerrar Cierra la ventana.
 * @param {Function} props.onRegistrar `(unidad, posiciones)`; resuelve a `true` si salió bien.
 * @returns {object} La ventana renderizada.
 */
export const ModalEsquemaLlantas = ({ unidad, guardando, ejemplo, onCerrar, onRegistrar }) => (
  <Dialog open={Boolean(unidad)} onClose={guardando ? undefined : onCerrar} maxWidth="md" fullWidth PaperProps={{ sx: DIALOG_PAPER_SX }} aria-label="Esquema de llantas">
    {unidad && <Contenido key={unidad.id} unidad={unidad} guardando={guardando} ejemplo={ejemplo} onCerrar={onCerrar} onRegistrar={onRegistrar} />}
  </Dialog>
)
