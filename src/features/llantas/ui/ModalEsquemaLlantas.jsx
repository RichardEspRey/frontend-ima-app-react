import { useState } from "react"

import { ESQUEMAS, TIPOS_CAMBIO, grupoDeLlanta } from "../../../entities/tire"
import { hoyLocal } from "../../../shared/lib/formato"
import {
  CHIP_INFO_SX, COLOR, DARK_BTN_SX, DIALOG_ACTIONS_SX, DIALOG_CONTENT_SX, DIALOG_PAPER_SX, DIALOG_TITLE_SX, GHOST_BTN_SX, ICON_BTN_SX, Selector,
} from "../../../shared/ui"
import { Close as CloseIcon, SwapHoriz as SwapHorizIcon } from "../../../shared/ui/iconos"
import { Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Stack, TextField, Typography } from "../../../shared/ui/piezas"
import { EsquemaLlantas } from "./EsquemaLlantas"

const DOS_COLUMNAS = { direction: { xs: "column", sm: "row" }, spacing: 2 }

const tipoDeCambio = (valor) => TIPOS_CAMBIO.find((tipo) => tipo.valor === valor)

const Posiciones = ({ posiciones }) => (
  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
    {posiciones.map((p) => <Chip key={p} label={`L${p}`} sx={CHIP_INFO_SX} />)}
  </Stack>
)

const FormularioCambio = ({ unidad, tipoCambio, posiciones, guardando, onRegresar, onGuardar }) => {
  const hoy = hoyLocal()
  const [datos, setDatos] = useState({ fecha: hoy, marca: "", proveedor: "", comentarios: "" })
  const [intentado, setIntentado] = useState(false)

  const errores = {
    fecha: !datos.fecha ? "Indica la fecha" : datos.fecha > hoy ? "No puede ser una fecha futura" : "",
    marca: datos.marca.trim() ? "" : "Escribe la marca",
    proveedor: datos.proveedor.trim() ? "" : "Escribe el proveedor",
  }
  const campo = (nombre) => ({
    value: datos[nombre],
    onChange: (evento) => setDatos((previos) => ({ ...previos, [nombre]: evento.target.value })),
    disabled: guardando,
    fullWidth: true,
    size: "small",
    error: intentado && Boolean(errores[nombre]),
    helperText: intentado ? errores[nombre] : "",
  })

  const guardar = () => {
    setIntentado(true)
    if (Object.values(errores).some(Boolean)) return
    onGuardar({ fecha: datos.fecha, marca: datos.marca.trim(), proveedor: datos.proveedor.trim(), comentarios: datos.comentarios.trim() })
  }

  return (
    <>
      <DialogTitle sx={DIALOG_TITLE_SX}>
        <Typography variant="h6" component="span" fontWeight={650} color={COLOR.TINTA}>Registrar cambio · {tipoDeCambio(tipoCambio).etiqueta}</Typography>
        <Typography variant="body2" color={COLOR.TEXTO_SUAVE}>{ESQUEMAS[unidad.tipo].nombre} {unidad.unidad}</Typography>
      </DialogTitle>
      <DialogContent sx={DIALOG_CONTENT_SX}>
        <Stack spacing={2.5}>
          <Posiciones posiciones={posiciones} />
          <Stack {...DOS_COLUMNAS}>
            <TextField label="Fecha del cambio" type="date" required inputProps={{ max: hoy }} {...campo("fecha")} />
            <TextField label="Número de llantas" value={posiciones.length} fullWidth size="small" InputProps={{ readOnly: true }} helperText="Automático según la selección" />
          </Stack>
          <Stack {...DOS_COLUMNAS}>
            <TextField label="Marca" required autoFocus inputProps={{ maxLength: 100 }} {...campo("marca")} />
            <TextField label="Proveedor" required inputProps={{ maxLength: 150 }} {...campo("proveedor")} />
          </Stack>
          <TextField label="Comentarios" multiline minRows={3} {...campo("comentarios")} />
        </Stack>
      </DialogContent>
      <DialogActions sx={DIALOG_ACTIONS_SX}>
        <Button variant="outlined" onClick={onRegresar} disabled={guardando} sx={GHOST_BTN_SX}>Regresar</Button>
        <Button variant="contained" onClick={guardar} loading={guardando} textoCargando="Guardando…" sx={DARK_BTN_SX}>Guardar cambio</Button>
      </DialogActions>
    </>
  )
}

const Contenido = ({ unidad, guardando, onCerrar, onRegistrar }) => {
  const [modoCambio, setModoCambio] = useState(false)
  const [tipoCambio, setTipoCambio] = useState("llanta")
  const [seleccion, setSeleccion] = useState([])
  const [enFormulario, setEnFormulario] = useState(false)

  // Cada registro es de una llanta, un yoyo o un eje: tocar otra reemplaza lo elegido.
  const alternar = (p) => setSeleccion((s) => (s.includes(p) ? [] : grupoDeLlanta(unidad.tipo, tipoCambio, p)))

  const elegirTipo = (tipo) => {
    setTipoCambio(tipo)
    setSeleccion([])
  }

  const terminar = () => {
    setModoCambio(false)
    elegirTipo("llanta")
    setEnFormulario(false)
  }

  const guardar = async (datos) => {
    if (await onRegistrar({ unidad, tipoCambio, posiciones: seleccion, ...datos })) terminar()
  }

  if (enFormulario) {
    return (
      <FormularioCambio
        unidad={unidad}
        tipoCambio={tipoCambio}
        posiciones={seleccion}
        guardando={guardando}
        onRegresar={() => setEnFormulario(false)}
        onGuardar={guardar}
      />
    )
  }

  return (
    <>
      <DialogTitle sx={DIALOG_TITLE_SX}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Box>
            <Typography variant="h6" component="span" fontWeight={650} color={COLOR.TINTA}>{ESQUEMAS[unidad.tipo].nombre} {unidad.unidad}</Typography>
            <Typography variant="body2" color={COLOR.TEXTO_SUAVE}>Esquema de llantas</Typography>
          </Box>
          <IconButton aria-label="Cerrar" onClick={onCerrar} size="small" sx={ICON_BTN_SX}><CloseIcon fontSize="small" /></IconButton>
        </Stack>
      </DialogTitle>

      <DialogContent sx={{ ...DIALOG_CONTENT_SX, overflowX: "auto" }}>
        {modoCambio && (
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2} alignItems={{ sm: "center" }} mb={1}>
            <Selector valor={tipoCambio} onChange={elegirTipo} opciones={TIPOS_CAMBIO} />
            <Typography sx={{ fontSize: "0.8125rem", color: COLOR.TEXTO_SUAVE }}>{tipoDeCambio(tipoCambio).ayuda}</Typography>
          </Stack>
        )}
        <EsquemaLlantas unidad={unidad} modoCambio={modoCambio} seleccion={seleccion} onAlternar={alternar} />
      </DialogContent>

      <DialogActions sx={{ ...DIALOG_ACTIONS_SX, justifyContent: "space-between" }}>
        <Box role="status">
          {modoCambio && (seleccion.length > 0
            ? <Posiciones posiciones={seleccion} />
            : <Typography sx={{ fontSize: "0.8125rem", color: COLOR.TEXTO_SUAVE }}>Marca lo que se cambió</Typography>)}
        </Box>
        {modoCambio ? (
          <Stack direction="row" spacing={1}>
            <Button variant="outlined" onClick={terminar} sx={GHOST_BTN_SX}>Cancelar</Button>
            <Button variant="contained" onClick={() => setEnFormulario(true)} disabled={seleccion.length === 0} sx={DARK_BTN_SX}>Continuar</Button>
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
 * @param {Function} props.onCerrar Cierra la ventana.
 * @param {Function} props.onRegistrar `{unidad, tipoCambio, posiciones, fecha, marca, proveedor, comentarios}`; resuelve a `true` si salió bien.
 * @returns {object} La ventana renderizada.
 */
export const ModalEsquemaLlantas = ({ unidad, guardando, onCerrar, onRegistrar }) => (
  <Dialog open={Boolean(unidad)} onClose={guardando ? undefined : onCerrar} maxWidth="md" fullWidth PaperProps={{ sx: DIALOG_PAPER_SX }} aria-label="Esquema de llantas">
    {unidad && <Contenido key={unidad.id} unidad={unidad} guardando={guardando} onCerrar={onCerrar} onRegistrar={onRegistrar} />}
  </Dialog>
)
