import { useState } from "react"
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material"
import PersonOutlineIcon from "@mui/icons-material/PersonOutline"

import {
  armarEnvios,
  cambiarComentario,
  comentarioDe,
  elegirValor,
  faltantes,
  useGuardarEncuesta,
  valorElegido,
} from "../../../entities/survey"
import { CAUSA_ERROR } from "../../../shared/api"
import {
  CARD_SX,
  DARK_BTN_SX,
  DIALOG_ACTIONS_SX,
  DIALOG_CONTENT_SX,
  DIALOG_PAPER_SX,
  DIALOG_TITLE_SX,
  PAGE_OVERLINE_SX,
  SECTION_TITLE_SX,
  Selector,
  notify,
} from "../../../shared/ui"
import { COLOR } from "../../../shared/ui/tokens"

const MAXIMO_COMENTARIO = 2000

const YA_RESPONDIDA = 409

function OpcionesPregunta({ opciones, valor, onElegir }) {
  return (
    <Selector
      valor={valor}
      onChange={onElegir}
      opciones={opciones.map((o) => ({ valor: o.id, etiqueta: o.etiqueta }))}
      sx={{ flexWrap: "wrap", "& .MuiToggleButton-root": { px: 1.75 } }}
    />
  )
}

function Contenido({ encuestas, contextoId, titulo, textoConfirmar, onCancelar, onGuardado }) {
  const [estado, setEstado] = useState({})
  const guardar = useGuardarEncuesta()
  const porContestar = faltantes(encuestas, estado)

  const confirmar = async () => {
    try {
      for (const encuesta of encuestas) {
        try {
          await guardar.mutateAsync({ encuestaId: encuesta.id, contextoId, envios: armarEnvios(encuesta, estado) })
        } catch (fallo) {
          const yaRespondida = fallo?.causa === CAUSA_ERROR.HTTP && fallo.detalle === YA_RESPONDIDA
          if (!yaRespondida) throw fallo
        }
      }
      onGuardado()
    } catch (fallo) {
      notify.error(fallo, "No se guardó la encuesta")
    }
  }

  return (
    <>
      <DialogTitle sx={DIALOG_TITLE_SX}>
        <Typography sx={PAGE_OVERLINE_SX}>Calificación del operador</Typography>
        <Typography variant="h6" sx={SECTION_TITLE_SX}>
          {titulo}
        </Typography>
      </DialogTitle>

      <DialogContent sx={DIALOG_CONTENT_SX}>
        <Stack spacing={3} sx={{ pt: 1 }}>
          {encuestas.map((encuesta) =>
            encuesta.sujetos.map((sujeto) => (
              <Paper key={`${encuesta.id}:${sujeto.id}`} elevation={0} sx={{ ...CARD_SX, bgcolor: COLOR.BLANCO }}>
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
                  <PersonOutlineIcon sx={{ color: COLOR.APAGADO }} />
                  <Box>
                    <Typography fontWeight={700} color={COLOR.TINTA}>
                      {sujeto.nombre}
                    </Typography>
                    <Typography variant="caption" color={COLOR.APAGADO}>
                      {encuesta.nombre}
                    </Typography>
                  </Box>
                </Stack>

                <Stack spacing={2.25}>
                  {encuesta.preguntas.map((pregunta) => (
                    <Box key={pregunta.id}>
                      <Typography
                        variant="caption"
                        fontWeight={700}
                        color={COLOR.APAGADO}
                        sx={{ textTransform: "uppercase", letterSpacing: "0.06em" }}
                      >
                        {pregunta.categoria}
                      </Typography>
                      <Typography variant="body2" color={COLOR.TINTA} sx={{ mb: 1 }}>
                        {pregunta.texto}
                      </Typography>
                      <OpcionesPregunta
                        opciones={encuesta.opciones}
                        valor={valorElegido(estado, encuesta.id, sujeto.id, pregunta.id)}
                        onElegir={(opcionId) =>
                          setEstado((e) => elegirValor(e, encuesta.id, sujeto.id, pregunta.id, opcionId))
                        }
                      />
                    </Box>
                  ))}
                  <TextField
                    label="Comentario (opcional)"
                    size="small"
                    multiline
                    minRows={2}
                    inputProps={{ maxLength: MAXIMO_COMENTARIO }}
                    value={comentarioDe(estado, encuesta.id, sujeto.id)}
                    onChange={(e) => {
                      const texto = e.target.value
                      setEstado((s) => cambiarComentario(s, encuesta.id, sujeto.id, texto))
                    }}
                  />
                </Stack>
              </Paper>
            )),
          )}
          {encuestas.some((e) => e.sujetos.length > 1) && (
            <Alert severity="info">Este viaje lleva dos operadores: se califica a cada uno.</Alert>
          )}
        </Stack>
      </DialogContent>

      <DialogActions sx={DIALOG_ACTIONS_SX}>
        <Typography variant="body2" color={COLOR.APAGADO} sx={{ mr: "auto" }}>
          {porContestar > 0 ? `Faltan ${porContestar} respuesta(s)` : "Listo para guardar"}
        </Typography>
        <Button onClick={onCancelar} disabled={guardar.isPending} color="inherit">
          Cancelar
        </Button>
        <Button
          variant="contained"
          onClick={confirmar}
          disabled={porContestar > 0 || guardar.isPending}
          startIcon={guardar.isPending ? <CircularProgress size={16} color="inherit" /> : null}
          sx={DARK_BTN_SX}
        >
          {textoConfirmar}
        </Button>
      </DialogActions>
    </>
  )
}

/**
 * El formulario de una o varias encuestas, un bloque por cada calificado.
 *
 * Pinta cualquier encuesta con cualquier escala: las preguntas y las opciones
 * vienen del servidor. No deja guardar hasta contestar todo; el comentario es
 * opcional. Si el servidor dice que una ya estaba contestada, la da por buena.
 *
 * @param {object} props Propiedades del componente.
 * @param {boolean} props.abierto Si se ve.
 * @param {Array.<object>} props.encuestas Encuestas con `preguntas`, `opciones` y `sujetos`.
 * @param {number} props.contextoId El registro (por ejemplo, el `trip_id`).
 * @param {string} props.titulo El título, por ejemplo «Antes del viaje · #123».
 * @param {string} [props.textoConfirmar] El texto del botón principal.
 * @param {Function} props.onCancelar Cierra sin guardar.
 * @param {Function} props.onGuardado Se llama cuando todo quedó guardado.
 * @returns {object} El diálogo.
 */
export function EncuestaDialog({
  abierto,
  encuestas = [],
  contextoId,
  titulo,
  textoConfirmar = "Guardar",
  onCancelar,
  onGuardado,
}) {
  return (
    <Dialog open={abierto} onClose={onCancelar} maxWidth="md" fullWidth PaperProps={{ sx: DIALOG_PAPER_SX }}>
      {abierto && (
        <Contenido
          encuestas={encuestas}
          contextoId={contextoId}
          titulo={titulo}
          textoConfirmar={textoConfirmar}
          onCancelar={onCancelar}
          onGuardado={onGuardado}
        />
      )}
    </Dialog>
  )
}
