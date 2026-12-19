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
  TextField,
  Typography,
} from "@mui/material"
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline"
import DoNotDisturbOnOutlinedIcon from "@mui/icons-material/DoNotDisturbOnOutlined"
import InboxOutlinedIcon from "@mui/icons-material/InboxOutlined"
import { useQueryClient } from "@tanstack/react-query"

import {
  LARGO_MAXIMO_MOTIVO,
  LLAVE_GASTOS,
  LLAVE_SOLICITUDES,
  aprobarSolicitud,
  resolverSolicitud,
  resumenDeGasto,
  useSolicitudes,
} from "../../../entities/expense"
import { fechaUtcALocal } from "../../../entities/notification"
import { COLOR, Selector, TINTE, notify } from "../../../shared/ui"

const VISTAS = [
  { valor: "pendiente", etiqueta: "Pendientes" },
  { valor: "resueltas", etiqueta: "Resueltas" },
]

const CHIP_ESTADO = {
  pendiente: { label: "Pendiente", fondo: TINTE.AMBAR.fondo, texto: TINTE.AMBAR.texto },
  aprobada: { label: "Aprobada · eliminado", fondo: COLOR.EXITO_FONDO, texto: COLOR.EXITO },
  rechazada: { label: "Rechazada", fondo: COLOR.RELLENO, texto: COLOR.TEXTO_SUAVE },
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
    <Dialog open={Boolean(solicitud)} onClose={guardando ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ fontWeight: 800, pb: 0.5 }}>
        {aprobar ? `¿Eliminar el gasto #${solicitud?.id_gasto}?` : `¿Rechazar la solicitud del gasto #${solicitud?.id_gasto}?`}
      </DialogTitle>
      <DialogContent>
        <Typography variant="body2" color={COLOR.APAGADO} sx={{ mb: 2 }}>
          {aprobar
            ? "Se elimina igual que con el botón de borrar: se revierte el stock que haya sumado al inventario y deja de aparecer en la lista."
            : "El gasto se queda como está. A quien lo pidió le llega un aviso con tu nota."}
        </Typography>
        <TextField
          id="nota-revision"
          label={aprobar ? "Nota (opcional)" : "Por qué se rechaza (opcional)"}
          value={nota}
          onChange={(e) => setNota(e.target.value.slice(0, LARGO_MAXIMO_MOTIVO))}
          multiline
          minRows={2}
          fullWidth
        />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} disabled={guardando} sx={{ textTransform: "none", fontWeight: 600, color: COLOR.TEXTO_SUAVE }}>
          Cancelar
        </Button>
        <Button
          variant="contained"
          onClick={confirmar}
          disabled={guardando}
          sx={{
            textTransform: "none",
            fontWeight: 700,
            borderRadius: 2,
            boxShadow: "none",
            bgcolor: aprobar ? COLOR.PELIGRO : COLOR.TINTA,
            "&:hover": { bgcolor: aprobar ? COLOR.PELIGRO : COLOR.TINTA_CLARA },
          }}
        >
          {guardando ? "Guardando…" : aprobar ? "Sí, eliminar" : "Rechazar"}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

/**
 * Una solicitud: el gasto, el motivo, quién y cuándo, y sus botones si sigue pendiente.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.s La solicitud.
 * @param {Function} props.onAprobar Abre la aprobación.
 * @param {Function} props.onRechazar Abre el rechazo.
 * @returns {object} La tarjeta.
 */
function Tarjeta({ s, onAprobar, onRechazar }) {
  const estado = CHIP_ESTADO[s.estado] ?? CHIP_ESTADO.pendiente
  const pendiente = s.estado === "pendiente"
  const chip = (label, fondo, texto) => (
    <Chip size="small" label={label} sx={{ height: 22, fontWeight: 700, fontSize: "0.7rem", bgcolor: fondo, color: texto }} />
  )
  return (
    <Paper elevation={0} sx={{ p: 2.5, borderRadius: 2, border: `1px solid ${COLOR.BORDE}` }}>
      <Stack direction={{ xs: "column", md: "row" }} spacing={2} justifyContent="space-between" alignItems={{ md: "center" }}>
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <Typography variant="subtitle1" fontWeight={800} color={COLOR.TINTA}>
              Gasto #{s.id_gasto}
            </Typography>
            {chip(estado.label, estado.fondo, estado.texto)}
            {pendiente && s.gasto?.eliminado && chip("El gasto ya no está en la lista", COLOR.PELIGRO_FONDO, COLOR.PELIGRO)}
          </Stack>
          <Typography variant="body2" color={COLOR.TEXTO_SUAVE} sx={{ mt: 0.25 }}>
            {resumenDeGasto(s.gasto) || "Sin datos del gasto"}
          </Typography>
          <Box sx={{ mt: 1.5, pl: 1.5, borderLeft: `3px solid ${TINTE.AMBAR.borde}` }}>
            <Typography variant="body2" color={COLOR.TINTA} sx={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
              {s.motivo}
            </Typography>
            <Typography variant="caption" color={COLOR.TENUE}>
              {s.solicitante || "Sin nombre"} · {horaCorta(s.solicitado_en)}
            </Typography>
          </Box>
          {!pendiente && (
            <Typography variant="caption" color={COLOR.APAGADO} sx={{ display: "block", mt: 1 }}>
              {s.estado === "aprobada" ? "Aprobó" : "Rechazó"} {s.revisor || "alguien"} · {horaCorta(s.revisado_en)}
              {s.nota_revision ? ` · «${s.nota_revision}»` : ""}
            </Typography>
          )}
        </Box>
        {pendiente && (
          <Stack direction="row" spacing={1} flexShrink={0}>
            <Button
              variant="outlined"
              startIcon={<DoNotDisturbOnOutlinedIcon />}
              onClick={() => onRechazar(s)}
              sx={{ textTransform: "none", fontWeight: 700, borderRadius: 2, color: COLOR.TEXTO, borderColor: COLOR.BORDE_FUERTE }}
            >
              Rechazar
            </Button>
            <Button
              variant="contained"
              startIcon={<CheckCircleOutlineIcon />}
              onClick={() => onAprobar(s)}
              sx={{ textTransform: "none", fontWeight: 700, borderRadius: 2, boxShadow: "none", bgcolor: COLOR.PELIGRO, "&:hover": { bgcolor: COLOR.PELIGRO } }}
            >
              {s.gasto?.eliminado ? "Marcar aprobada" : "Aprobar y eliminar"}
            </Button>
          </Stack>
        )}
      </Stack>
    </Paper>
  )
}

/**
 * La pestaña «Solicitudes de eliminación» del Administrador gastos: las pendientes para
 * aprobar o rechazar, y las resueltas en los últimos 30 días.
 *
 * @param {object} props Propiedades del componente.
 * @param {string} props.idUsuario Quién revisa.
 * @returns {object} El panel.
 */
export function SolicitudesEliminacion({ idUsuario }) {
  const [vista, setVista] = useState("pendiente")
  const [decidiendo, setDecidiendo] = useState({ solicitud: null, decision: null })
  const { data: lista, isLoading, error } = useSolicitudes(vista === "pendiente" ? "pendiente" : "resueltas")

  let contenido
  if (isLoading) {
    contenido = (
      <Stack alignItems="center" sx={{ py: 6 }}>
        <CircularProgress size={26} />
      </Stack>
    )
  } else if (error) {
    contenido = (
      <Typography color={COLOR.PELIGRO} variant="body2">
        {error.message}
      </Typography>
    )
  } else if (!lista?.length) {
    contenido = (
      <Paper elevation={0} sx={{ py: 6, textAlign: "center", border: `1px dashed ${COLOR.BORDE}`, borderRadius: 2, bgcolor: COLOR.BLANCO }}>
        <InboxOutlinedIcon sx={{ fontSize: 36, color: COLOR.BORDE_FUERTE }} />
        <Typography variant="body2" color={COLOR.TENUE} sx={{ mt: 1 }}>
          {vista === "pendiente" ? "No hay solicitudes pendientes." : "No hay solicitudes resueltas en los últimos 30 días."}
        </Typography>
      </Paper>
    )
  } else {
    contenido = (
      <Stack spacing={1.5}>
        {lista.map((s) => (
          <Tarjeta
            key={s.id}
            s={s}
            onAprobar={(sol) => setDecidiendo({ solicitud: sol, decision: "aprobar" })}
            onRechazar={(sol) => setDecidiendo({ solicitud: sol, decision: "rechazar" })}
          />
        ))}
      </Stack>
    )
  }

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }} flexWrap="wrap" gap={1}>
        <Typography variant="body2" color={COLOR.APAGADO}>
          {vista === "pendiente"
            ? "Revisa cada solicitud: si procede, apruébala y el gasto se elimina; si no, recházala."
            : "Solicitudes resueltas en los últimos 30 días."}
        </Typography>
        <Selector valor={vista} onChange={setVista} opciones={VISTAS} />
      </Stack>
      {contenido}
      <Decision
        solicitud={decidiendo.solicitud}
        decision={decidiendo.decision}
        idUsuario={idUsuario}
        onClose={() => setDecidiendo({ solicitud: null, decision: null })}
      />
    </Box>
  )
}
