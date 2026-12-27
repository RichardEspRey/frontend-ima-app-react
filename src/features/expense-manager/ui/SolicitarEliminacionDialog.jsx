import { useEffect, useState } from "react"
import {
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from "../../../shared/ui/piezas"
import { useQueryClient } from "@tanstack/react-query"

import { LARGO_MAXIMO_MOTIVO, LLAVE_SOLICITUDES, MOTIVOS_SUGERIDOS, solicitarEliminacion, validarMotivo } from "../../../entities/expense"
import {
  COLOR,
  DIALOG_ACTIONS_SX,
  DIALOG_CONTENT_SX,
  DIALOG_PAPER_SX,
  DIALOG_TITLE_SX,
  GHOST_BTN_SX,
  TINTE,
  notify,
} from "../../../shared/ui"
import { mensajeDeError } from '../../../shared/api'
import { palomear } from "../../../shared/ui/animar"

/**
 * Diálogo para pedir que se elimine un gasto, con el motivo.
 *
 * El gasto no se borra aquí: queda una solicitud que revisa quien tiene `gastos_eliminar`.
 *
 * @param {object} props Propiedades del componente.
 * @param {(object|null)} props.gasto El gasto; sin él, el diálogo está cerrado.
 * @param {Function} props.onClose Cierra el diálogo.
 * @returns {object} El diálogo.
 */
export function SolicitarEliminacionDialog({ gasto, onClose }) {
  const [motivo, setMotivo] = useState("")
  const [error, setError] = useState("")
  const [enviando, setEnviando] = useState(false)
  const cliente = useQueryClient()

  useEffect(() => {
    setMotivo("")
    setError("")
  }, [gasto?.id_gasto])

  const enviar = async () => {
    const validado = validarMotivo(motivo)
    if (!validado.ok) {
      setError(validado.error)
      return
    }
    setEnviando(true)
    try {
      await solicitarEliminacion({ idGasto: gasto.id_gasto, motivo: validado.motivo })
      cliente.invalidateQueries({ queryKey: LLAVE_SOLICITUDES })
      await palomear()
      notify.discreto("Solicitud enviada a revisión.", "success")
      onClose()
    } catch (fallo) {
      setError(mensajeDeError(fallo))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Dialog open={Boolean(gasto)} onClose={enviando ? undefined : onClose} fullWidth maxWidth="sm" PaperProps={{ sx: DIALOG_PAPER_SX }}>
      <DialogTitle sx={DIALOG_TITLE_SX}>
        <Typography variant="h6" fontWeight={650} color={COLOR.TINTA}>
          Solicitar la eliminación del gasto #{gasto?.id_gasto}
        </Typography>
        <Typography variant="body2" color={COLOR.APAGADO} sx={{ mt: 0.5 }}>
          La solicitud será revisada antes de eliminar el gasto. Recibirás un aviso con la resolución.
        </Typography>
      </DialogTitle>
      <DialogContent sx={DIALOG_CONTENT_SX}>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 1.5 }}>
          {MOTIVOS_SUGERIDOS.map((sugerido) => (
            <Chip
              key={sugerido}
              label={sugerido}
              size="small"
              variant="outlined"
              onClick={() => {
                setMotivo((actual) => (actual.trim() ? `${actual.trim()}. ${sugerido}` : sugerido))
                setError("")
              }}
              sx={{ fontWeight: 600, bgcolor: COLOR.BLANCO }}
            />
          ))}
        </Stack>
        <TextField
          id="motivo-eliminacion"
          label="Motivo"
          placeholder="Ej. Está duplicado con el gasto #1701, se capturó dos veces."
          value={motivo}
          onChange={(e) => {
            setMotivo(e.target.value.slice(0, LARGO_MAXIMO_MOTIVO))
            setError("")
          }}
          multiline
          minRows={3}
          fullWidth
          autoFocus
          error={Boolean(error)}
          sx={{ bgcolor: COLOR.BLANCO }}
          helperText={error || `${motivo.trim().length}/${LARGO_MAXIMO_MOTIVO}`}
        />
      </DialogContent>
      <DialogActions sx={DIALOG_ACTIONS_SX}>
        <Button variant="outlined" onClick={onClose} disabled={enviando} sx={GHOST_BTN_SX}>
          Cancelar
        </Button>
        <Button
          variant="contained"
          onClick={enviar}
          loading={enviando} textoCargando="Enviando…"
          sx={{
            textTransform: "none",
            fontWeight: 600,
            borderRadius: 2,
            px: 3,
            py: 1.1,
            boxShadow: "none",
            bgcolor: TINTE.AMBAR.solido,
            "&:hover": { bgcolor: COLOR.AVISO_SOLIDO },
          }}
        >
          Enviar solicitud
        </Button>
      </DialogActions>
    </Dialog>
  )
}
