import { useEffect, useState } from "react"
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "../../../shared/ui/piezas"
import {
  CheckCircleOutline as CheckCircleOutlineIcon,
  DoNotDisturbOnOutlined as DoNotDisturbOnOutlinedIcon,
} from "../../../shared/ui/iconos"
import { useQueryClient } from "@tanstack/react-query"

import {
  LARGO_MAXIMO_MOTIVO,
  LLAVE_GASTOS,
  LLAVE_SOLICITUDES,
  aprobarSolicitud,
  resolverSolicitud,
  useSolicitudes,
} from "../../../entities/expense"
import { fechaUtcALocal } from "../../../entities/notification"
import {
  CELL_MUTED_SX,
  CELL_STRONG_SX,
  CELL_SX,
  CHIP_DANGER_SX,
  CHIP_OK_SX,
  CHIP_SX,
  CHIP_WARN_SX,
  COLOR,
  DIALOG_ACTIONS_SX,
  DIALOG_CONTENT_SX,
  DIALOG_PAPER_SX,
  DIALOG_TITLE_SX,
  GHOST_BTN_SX,
  HEADER_CELL_SX,
  HEADER_ROW_SX,
  Pestanas,
  TABLE_CONTAINER_SX,
  TINTE,
  notify,
} from "../../../shared/ui"
import { mensajeDeError } from '../../../shared/api'
import { Paginacion, usePaginacion } from "../../../shared/ui"

const CHIP_NEUTRO_SX = { ...CHIP_SX, bgcolor: COLOR.LIENZO, color: COLOR.TEXTO_SUAVE, border: `1px solid ${COLOR.BORDE}` }

const ESTADO = {
  pendiente: { label: "Pendiente", sx: CHIP_WARN_SX },
  aprobada: { label: "Aprobada · eliminado", sx: CHIP_OK_SX },
  rechazada: { label: "Rechazada", sx: CHIP_NEUTRO_SX },
}

const PESTANAS = [
  { id: "pendiente", etiqueta: "Pendientes", vacio: "No hay solicitudes pendientes." },
  { id: "resueltas", etiqueta: "Resueltas · 30 días", vacio: "No hay solicitudes resueltas en los últimos 30 días." },
]

const BTN_PELIGRO_SX = {
  fontWeight: 600,
  borderRadius: 2,
  textTransform: "none",
  boxShadow: "none",
  px: 2,
  py: 0.75,
  whiteSpace: "nowrap",
  bgcolor: COLOR.PELIGRO_SOLIDO,
  "&:hover": { bgcolor: COLOR.PELIGRO_SOLIDO, boxShadow: "none" },
}

const COLUMNAS = 7

const montoDe = (gasto) => {
  if (gasto?.monto === null || gasto?.monto === undefined) return "—"
  const valor = Number(gasto.monto).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  return `$${valor} ${gasto.moneda === "MXN" ? "MXN" : "USD"}`
}

const horaCorta = (utc) => fechaUtcALocal(utc).slice(0, 16)

/**
 * Confirmación de aprobar (elimina el gasto) o rechazar una solicitud, con nota opcional.
 *
 * @param {object} props Propiedades del componente.
 * @param {(object|null)} props.solicitud La solicitud; sin ella está cerrado.
 * @param {string} props.decision `aprobar` o `rechazar`.
 * @param {string} props.idUsuario Quién decide.
 * @param {Function} props.onClose Cierra el diálogo.
 * @returns {object} El diálogo.
 */
function Decision({ solicitud, decision, idUsuario, onClose }) {
  const [nota, setNota] = useState("")
  const [guardando, setGuardando] = useState(false)
  const cliente = useQueryClient()
  const aprobar = decision === "aprobar"

  useEffect(() => {
    setNota("")
  }, [solicitud?.id, decision])

  const refrescar = () => {
    cliente.invalidateQueries({ queryKey: LLAVE_SOLICITUDES })
    cliente.invalidateQueries({ queryKey: LLAVE_GASTOS })
  }

  const confirmar = async () => {
    setGuardando(true)
    try {
      if (aprobar) await aprobarSolicitud({ solicitud, idUsuario, nota })
      else await resolverSolicitud({ id: solicitud.id, decision: "rechazar", nota })
      notify.discreto(aprobar ? `Gasto #${solicitud.id_gasto} eliminado.` : "Solicitud rechazada.", "success")
      onClose()
    } catch (fallo) {
      notify.error(fallo)
    } finally {
      refrescar()
      setGuardando(false)
    }
  }

  return (
    <Dialog open={Boolean(solicitud)} onClose={guardando ? undefined : onClose} fullWidth maxWidth="sm" PaperProps={{ sx: DIALOG_PAPER_SX }}>
      <DialogTitle sx={DIALOG_TITLE_SX}>
        <Typography variant="h6" fontWeight={650} color={COLOR.TINTA}>
          {aprobar ? `¿Eliminar el gasto #${solicitud?.id_gasto}?` : `¿Rechazar la solicitud del gasto #${solicitud?.id_gasto}?`}
        </Typography>
        <Typography variant="body2" color={COLOR.APAGADO} sx={{ mt: 0.5 }}>
          {aprobar
            ? "El gasto dejará de aparecer en la lista y se revertirá el stock que haya sumado al inventario."
            : "El gasto se conserva. El solicitante recibirá un aviso con tu nota."}
        </Typography>
      </DialogTitle>
      <DialogContent sx={DIALOG_CONTENT_SX}>
        {solicitud && (
          <Box sx={{ mb: 2, p: 1.5, borderRadius: 2, bgcolor: COLOR.RELLENO }}>
            <Typography variant="body2" color={COLOR.TINTA} sx={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
              {solicitud.motivo}
            </Typography>
            <Typography variant="caption" color={COLOR.TENUE}>
              {solicitud.solicitante || "Sin nombre"} · {horaCorta(solicitud.solicitado_en)}
            </Typography>
          </Box>
        )}
        <TextField
          id="nota-revision"
          label={aprobar ? "Nota (opcional)" : "Motivo del rechazo (opcional)"}
          value={nota}
          onChange={(e) => setNota(e.target.value.slice(0, LARGO_MAXIMO_MOTIVO))}
          multiline
          minRows={2}
          fullWidth
          sx={{ bgcolor: COLOR.BLANCO }}
        />
      </DialogContent>
      <DialogActions sx={DIALOG_ACTIONS_SX}>
        <Button variant="outlined" onClick={onClose} disabled={guardando} sx={GHOST_BTN_SX}>
          Cancelar
        </Button>
        <Button
          variant="contained"
          onClick={confirmar}
          disabled={guardando}
          sx={{
            textTransform: "none",
            fontWeight: 600,
            borderRadius: 2,
            boxShadow: "none",
            bgcolor: aprobar ? COLOR.PELIGRO_SOLIDO : COLOR.ACCION,
            "&:hover": { bgcolor: aprobar ? COLOR.PELIGRO_SOLIDO : COLOR.ACCION_HOVER },
          }}
        >
          {guardando ? "Guardando…" : aprobar ? "Eliminar" : "Rechazar"}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

/**
 * La pestaña «Solicitudes de eliminación» del Administrador gastos, con el estilo de las
 * tablas de Pago a Operadores: pendientes para aprobar o rechazar, y resueltas en 30 días.
 *
 * @param {object} props Propiedades del componente.
 * @param {string} props.idUsuario Quién revisa.
 * @returns {object} El panel.
 */
export function SolicitudesEliminacion({ idUsuario }) {
  const [pestana, setPestana] = useState("pendiente")
  const [decidiendo, setDecidiendo] = useState({ solicitud: null, decision: null })
  const pendientes = useSolicitudes("pendiente")
  const resueltas = useSolicitudes("resueltas")
  const consultas = { pendiente: pendientes, resueltas }
  const { data: lista, isLoading, error } = consultas[pestana]
  const esPendiente = pestana === "pendiente"
  const paginas = usePaginacion(lista, { reiniciarCon: pestana })

  let filas
  if (isLoading) {
    filas = (
      <TableRow>
        <TableCell colSpan={COLUMNAS} align="center" sx={{ py: 6 }}>
          <CircularProgress size={28} />
        </TableCell>
      </TableRow>
    )
  } else if (!lista?.length) {
    filas = (
      <TableRow>
        <TableCell colSpan={COLUMNAS} align="center" sx={{ py: 6 }}>
          <Typography color={COLOR.TENUE} variant="body2">
            {error ? mensajeDeError(error) : PESTANAS.find((p) => p.id === pestana).vacio}
          </Typography>
        </TableCell>
      </TableRow>
    )
  } else {
    filas = paginas.visibles.map((s) => {
      const estado = ESTADO[s.estado] ?? ESTADO.pendiente
      return (
        <TableRow key={s.id} hover sx={{ verticalAlign: "top" }}>
          <TableCell>
            <Typography variant="body2" sx={{ ...CELL_STRONG_SX, whiteSpace: "nowrap" }}>
              #{s.id_gasto}
            </Typography>
            <Typography variant="caption" sx={CELL_MUTED_SX}>
              {s.gasto?.fecha || "—"}
            </Typography>
          </TableCell>
          <TableCell sx={{ maxWidth: 220 }}>
            <Typography variant="body2" sx={CELL_SX} noWrap title={s.gasto?.proveedor || s.gasto?.descripcion || ""}>
              {s.gasto?.proveedor || s.gasto?.descripcion || "—"}
            </Typography>
            {esPendiente && s.gasto?.eliminado && <Chip size="small" label="Ya no está en la lista" sx={{ ...CHIP_DANGER_SX, mt: 0.5 }} />}
          </TableCell>
          <TableCell align="right">
            <Typography variant="body2" sx={{ ...CELL_STRONG_SX, whiteSpace: "nowrap" }}>
              {montoDe(s.gasto)}
            </Typography>
          </TableCell>
          <TableCell sx={{ maxWidth: 360 }}>
            <Typography variant="body2" sx={{ ...CELL_SX, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
              {s.motivo}
            </Typography>
          </TableCell>
          <TableCell sx={{ whiteSpace: "nowrap" }}>
            <Typography variant="body2" sx={CELL_SX}>
              {s.solicitante || "—"}
            </Typography>
            <Typography variant="caption" sx={CELL_MUTED_SX}>
              {horaCorta(s.solicitado_en)}
            </Typography>
          </TableCell>
          <TableCell>
            <Chip size="small" label={estado.label} sx={estado.sx} />
            {!esPendiente && s.nota_revision && (
              <Tooltip title={s.nota_revision}>
                <Typography variant="caption" sx={{ ...CELL_MUTED_SX, display: "block", mt: 0.5, maxWidth: 200 }} noWrap>
                  «{s.nota_revision}»
                </Typography>
              </Tooltip>
            )}
          </TableCell>
          <TableCell align="center">
            {esPendiente ? (
              <Stack direction="row" spacing={1} justifyContent="center">
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<DoNotDisturbOnOutlinedIcon />}
                  onClick={() => setDecidiendo({ solicitud: s, decision: "rechazar" })}
                  sx={{ ...GHOST_BTN_SX, px: 1.5, py: 0.6, whiteSpace: "nowrap" }}
                >
                  Rechazar
                </Button>
                <Button
                  size="small"
                  variant="contained"
                  startIcon={<CheckCircleOutlineIcon />}
                  onClick={() => setDecidiendo({ solicitud: s, decision: "aprobar" })}
                  sx={BTN_PELIGRO_SX}
                >
                  {s.gasto?.eliminado ? "Marcar aprobada" : "Aprobar y eliminar"}
                </Button>
              </Stack>
            ) : (
              <Box sx={{ whiteSpace: "nowrap", textAlign: "left" }}>
                <Typography variant="body2" sx={CELL_SX}>
                  {s.revisor || "—"}
                </Typography>
                <Typography variant="caption" sx={CELL_MUTED_SX}>
                  {horaCorta(s.revisado_en)}
                </Typography>
              </Box>
            )}
          </TableCell>
        </TableRow>
      )
    })
  }

  return (
    <Box>
      <Pestanas
        valor={pestana}
        onChange={setPestana}
        sx={{ mb: 3 }}
        pestanas={PESTANAS.map((p) => ({
          id: p.id,
          etiqueta: consultas[p.id].data ? `${p.etiqueta} · ${consultas[p.id].data.length}` : p.etiqueta,
        }))}
      />

      <TableContainer fijarUltima component={Paper} elevation={0} sx={TABLE_CONTAINER_SX}>
        <Table size="small">
          <TableHead>
            <TableRow sx={HEADER_ROW_SX}>
              <TableCell sx={HEADER_CELL_SX}>Gasto #</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Proveedor / descripción</TableCell>
              <TableCell sx={{ ...HEADER_CELL_SX, textAlign: "right" }}>Monto</TableCell>
              <TableCell sx={{ ...HEADER_CELL_SX, minWidth: 240 }}>Motivo</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Solicitó</TableCell>
              <TableCell sx={HEADER_CELL_SX}>{esPendiente ? "Estatus" : "Resolución"}</TableCell>
              <TableCell sx={{ ...HEADER_CELL_SX, textAlign: "center" }}>{esPendiente ? "Acciones" : "Revisó"}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>{filas}</TableBody>
        </Table>
      </TableContainer>
      <Paginacion {...paginas.props} soloSiHaceFalta />

      <Decision
        solicitud={decidiendo.solicitud}
        decision={decidiendo.decision}
        idUsuario={idUsuario}
        onClose={() => setDecidiendo({ solicitud: null, decision: null })}
      />
    </Box>
  )
}
