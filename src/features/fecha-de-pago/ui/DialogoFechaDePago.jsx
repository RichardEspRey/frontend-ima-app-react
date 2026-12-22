import { useState } from "react"
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from "../../../shared/ui/piezas"
import { CheckCircleOutline as CheckCircleOutlineIcon } from "../../../shared/ui/iconos"
import {
  CampoFecha,
  aTextoFecha,
  CARD_SX,
  CHIP_DANGER_SX,
  CHIP_OK_SX,
  CHIP_SX,
  CHIP_WARN_SX,
  DARK_BTN_SX,
  DIALOG_ACTIONS_SX,
  DIALOG_CONTENT_SX,
  DIALOG_PAPER_SX,
  DIALOG_TITLE_SX,
  GHOST_BTN_SX,
  SECTION_LABEL_SX,
  SECTION_TITLE_SX,
} from "../../../shared/ui"
import { COLOR } from "../../../shared/ui/tokens"
import { moneda } from "../../../shared/lib/formato"
import { diasEntre, fechaCorta, fechaDeFinalizacion, fechaDePagoValida } from "../../../entities/finance"

const NUMERO_SX = { fontVariantNumeric: "tabular-nums" }

/**
 * Pregunta en qué fecha se hizo el pago de una etapa que pasa de naranja a verde.
 *
 * Usa el marco de diálogos de `shared/ui` y muestra los datos de la etapa y
 * los días de crédito que resultan de la fecha elegida, con los mismos
 * umbrales que la tabla (30 y 45 días). Arranca en hoy y no deja elegir
 * fechas futuras ni anteriores al cobro; cancelar deja el status como estaba.
 *
 * @param {object} props Propiedades del componente.
 * @param {(object|null)} props.etapa La etapa que se marca como pagada; `null` lo cierra.
 * @param {Function} props.onConfirmar Recibe la fecha elegida, `AAAA-MM-DD`.
 * @param {Function} props.onCancelar Cierra sin cambiar nada.
 * @returns {object} El diálogo renderizado.
 */
export function DialogoFechaDePago({ etapa, onConfirmar, onCancelar }) {
  return (
    <Dialog open={Boolean(etapa)} onClose={onCancelar} maxWidth="xs" fullWidth PaperProps={{ sx: DIALOG_PAPER_SX }}>
      {etapa && <Contenido key={etapa.trip_stage_id} etapa={etapa} onConfirmar={onConfirmar} onCancelar={onCancelar} />}
    </Dialog>
  )
}

function Dato({ etiqueta, children }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography sx={SECTION_LABEL_SX}>{etiqueta}</Typography>
      <Typography variant="body2" sx={{ color: COLOR.TINTA, fontWeight: 600, ...NUMERO_SX }} noWrap>
        {children}
      </Typography>
    </Box>
  )
}

function chipDeDias(dias) {
  if (dias == null) return CHIP_SX
  if (dias > 45) return CHIP_DANGER_SX
  if (dias > 30) return CHIP_WARN_SX
  return CHIP_OK_SX
}

function Contenido({ etapa, onConfirmar, onCancelar }) {
  const hoy = aTextoFecha(new Date())
  const [fecha, setFecha] = useState(hoy)
  const inicio = fechaDeFinalizacion(etapa)
  const problema = fechaDePagoValida(fecha, etapa, hoy)
  const dias = problema ? null : diasEntre(inicio, fecha)
  const ruta = [etapa.origin, etapa.destination].filter(Boolean).join(" → ")

  return (
    <>
      <DialogTitle sx={DIALOG_TITLE_SX}>
        <Typography variant="h6" sx={SECTION_TITLE_SX}>
          ¿En qué fecha se hizo el pago?
        </Typography>
        <Typography variant="body2" sx={{ color: COLOR.APAGADO }}>
          Con esta fecha se calculan los días de crédito.
        </Typography>
      </DialogTitle>
      <DialogContent sx={{ ...DIALOG_CONTENT_SX, "&&": { pt: { xs: 2, md: 3 } } }}>
        <Box sx={{ ...CARD_SX, bgcolor: COLOR.BLANCO, display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 2 }}>
          <Dato etiqueta="INVOICE">{etapa.invoice_number || "—"}</Dato>
          <Dato etiqueta="TARIFA">{etapa.rate_tarifa != null ? moneda(etapa.rate_tarifa) : "—"}</Dato>
          <Dato etiqueta="COMPAÑÍA">{etapa.company_name || "—"}</Dato>
          <Dato etiqueta="COBRADA EL">{inicio ? fechaCorta(inicio) : "—"}</Dato>
          {ruta && (
            <Box sx={{ gridColumn: "1 / -1" }}>
              <Dato etiqueta="RUTA">{ruta}</Dato>
            </Box>
          )}
        </Box>

        <CampoFecha
          label="Fecha del pago"
          value={fecha}
          onChange={(valor) => setFecha(aTextoFecha(valor))}
          min={inicio || undefined}
          max={hoy}
          size="medium"
          sx={{ mt: 3, "& .ImaInputBase-root": { bgcolor: COLOR.BLANCO, borderRadius: 2 } }}
        />
        <Typography variant="caption" color="error" sx={{ display: "block", minHeight: 20, mt: 0.5 }}>
          {problema ?? ""}
        </Typography>

        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Typography variant="body2" sx={{ color: COLOR.TEXTO_SUAVE }}>
            Días de crédito
          </Typography>
          <Chip
            size="small"
            label={dias == null ? "—" : `${dias} ${dias === 1 ? "día" : "días"}`}
            sx={{ ...chipDeDias(dias), ...NUMERO_SX }}
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={DIALOG_ACTIONS_SX}>
        <Button variant="outlined" onClick={onCancelar} sx={GHOST_BTN_SX}>
          Cancelar
        </Button>
        <Button
          variant="contained"
          onClick={() => onConfirmar(fecha)}
          disabled={Boolean(problema)}
          startIcon={<CheckCircleOutlineIcon />}
          sx={DARK_BTN_SX}
        >
          Marcar como pagada
        </Button>
      </DialogActions>
    </>
  )
}
