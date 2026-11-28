import { useState } from "react"
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Typography } from "@mui/material"
import { CampoFecha, aTextoFecha } from "../../../shared/ui"
import { fechaCorta, fechaDeFinalizacion, fechaDePagoValida } from "../../../entities/finance"

/**
 * Pregunta en qué fecha se hizo el pago de una etapa que pasa de naranja a verde.
 *
 * Arranca en hoy y no deja elegir fechas futuras ni anteriores al cobro. Con
 * esa fecha se calculan los días de crédito; cancelar deja el status como
 * estaba.
 *
 * @param {object} props Propiedades del componente.
 * @param {(object|null)} props.etapa La etapa que se marca como pagada; `null` lo cierra.
 * @param {Function} props.onConfirmar Recibe la fecha elegida, `AAAA-MM-DD`.
 * @param {Function} props.onCancelar Cierra sin cambiar nada.
 * @returns {object} El diálogo renderizado.
 */
export function DialogoFechaDePago({ etapa, onConfirmar, onCancelar }) {
  return (
    <Dialog open={Boolean(etapa)} onClose={onCancelar} maxWidth="xs" fullWidth>
      {etapa && <Contenido key={etapa.trip_stage_id} etapa={etapa} onConfirmar={onConfirmar} onCancelar={onCancelar} />}
    </Dialog>
  )
}

function Contenido({ etapa, onConfirmar, onCancelar }) {
  const hoy = aTextoFecha(new Date())
  const [fecha, setFecha] = useState(hoy)
  const inicio = fechaDeFinalizacion(etapa)
  const problema = fechaDePagoValida(fecha, etapa, hoy)

  return (
    <>
      <DialogTitle>¿En qué fecha se hizo el pago?</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <Typography variant="body2" color="text.secondary">
            Invoice <b>{etapa.invoice_number || "-"}</b>
            {inicio ? ` · cobrada el ${fechaCorta(inicio)}` : ""}. Con esta fecha se calculan los días de crédito.
          </Typography>
          <CampoFecha
            label="Fecha del pago"
            value={fecha}
            onChange={(valor) => setFecha(aTextoFecha(valor))}
            min={inicio || undefined}
            max={hoy}
          />
          {problema && (
            <Typography variant="caption" color="error">
              {problema}
            </Typography>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancelar}>Cancelar</Button>
        <Button variant="contained" disabled={Boolean(problema)} onClick={() => onConfirmar(fecha)}>
          Marcar como pagada
        </Button>
      </DialogActions>
    </>
  )
}
