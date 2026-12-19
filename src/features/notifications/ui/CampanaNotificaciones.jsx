import { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  Avatar,
  Badge,
  Box,
  Button,
  Divider,
  IconButton,
  List,
  ListItemAvatar,
  ListItemButton,
  ListItemText,
  Popover,
  Typography,
} from "@mui/material"
import BuildIcon from "@mui/icons-material/Build"
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline"
import DeleteSweepOutlinedIcon from "@mui/icons-material/DeleteSweepOutlined"
import TaskAltIcon from "@mui/icons-material/TaskAlt"
import DescriptionIcon from "@mui/icons-material/Description"
import EventAvailableIcon from "@mui/icons-material/EventAvailable"
import EventBusyIcon from "@mui/icons-material/EventBusy"
import FactCheckIcon from "@mui/icons-material/FactCheck"
import HourglassTopIcon from "@mui/icons-material/HourglassTop"
import LocalGasStationIcon from "@mui/icons-material/LocalGasStation"
import CloseIcon from "@mui/icons-material/Close"
import ClearAllIcon from "@mui/icons-material/ClearAll"
import DoneAllIcon from "@mui/icons-material/DoneAll"
import LocalShippingIcon from "@mui/icons-material/LocalShipping"
import NotificationsNoneIcon from "@mui/icons-material/NotificationsNone"
import SettingsIcon from "@mui/icons-material/Settings"
import SummarizeIcon from "@mui/icons-material/Summarize"

import { UNIDAD } from "../../../entities/maintenance-point"
import { TIPO_AVISO, tiempoRelativo } from "../../../entities/notification"
import { useViajesFiltrosStore } from "../../../store/useViajesFiltrosStore"
import { COLOR, Pestanas, TINTE } from "../../../shared/ui"
import { FILTRO_CAMPANA, useCampanaNotificaciones } from "../model/useCampanaNotificaciones"
import { useAvisosPublicados } from "../model/avisosPublicados"

const DESHACER_MS = 6000

const BOTON_PIE_SX = { textTransform: "none", fontWeight: 700, borderRadius: 2 }

const PESTANAS = [
  { id: FILTRO_CAMPANA.TODAS, etiqueta: "Todas" },
  { id: FILTRO_CAMPANA.NO_LEIDAS, etiqueta: "Sin leer" },
  { id: FILTRO_CAMPANA.LEIDAS, etiqueta: "Leídas" },
]

const ASPECTO_BL = { icono: LocalShippingIcon, fondo: COLOR.INFO_FONDO, texto: COLOR.INFO }
const ASPECTO_TALLER = { icono: BuildIcon, fondo: TINTE.NARANJA.fondo, texto: TINTE.NARANJA.texto }

const ASPECTO_POR_TIPO = {
  inspeccion: ASPECTO_TALLER,
  [TIPO_AVISO.MANTENIMIENTO]: ASPECTO_TALLER,
  [TIPO_AVISO.DIESEL]: { icono: LocalGasStationIcon, fondo: TINTE.AMBAR.fondo, texto: TINTE.AMBAR.texto },
  [TIPO_AVISO.PROGRAMACION]: { icono: EventAvailableIcon, fondo: TINTE.TEAL.fondo, texto: TINTE.TEAL.texto },
  [TIPO_AVISO.DESPACHO]: ASPECTO_BL,
  [TIPO_AVISO.SAFETY]: { icono: FactCheckIcon, fondo: TINTE.INDIGO.fondo, texto: TINTE.INDIGO.texto },
  [TIPO_AVISO.DOCUMENTOS]: { icono: DescriptionIcon, fondo: TINTE.VIOLETA.fondo, texto: TINTE.VIOLETA.texto },
  [TIPO_AVISO.DOC_POR_VENCER]: { icono: HourglassTopIcon, fondo: TINTE.AMBAR.fondo, texto: TINTE.AMBAR.texto },
  [TIPO_AVISO.DOC_VENCIDO]: { icono: EventBusyIcon, fondo: COLOR.PELIGRO_FONDO, texto: COLOR.PELIGRO },
  [TIPO_AVISO.DOC_SEMANAL]: { icono: SummarizeIcon, fondo: COLOR.RELLENO, texto: COLOR.TEXTO },
  [TIPO_AVISO.COMENTARIO]: { icono: ChatBubbleOutlineIcon, fondo: COLOR.INFO_FONDO, texto: COLOR.INFO },
  [TIPO_AVISO.SIN_DIESEL]: { icono: LocalGasStationIcon, fondo: COLOR.PELIGRO_FONDO, texto: COLOR.PELIGRO },
  [TIPO_AVISO.SOLICITUD_ELIMINACION]: { icono: DeleteSweepOutlinedIcon, fondo: TINTE.AMBAR.fondo, texto: TINTE.AMBAR.texto },
  [TIPO_AVISO.SOLICITUD_RESUELTA]: { icono: TaskAltIcon, fondo: COLOR.RELLENO, texto: COLOR.TEXTO },
}

/**
 * Lo que un renglón de la campana enseña y a dónde lleva, según el tipo de aviso.
 *
 * Los BL firmados vienen del servidor sin tipo; las inspecciones traen sus
 * propios campos; el resto de avisos ya llega con título, subtítulo y destino.
 *
 * @param {object} notificacion La notificación o el aviso.
 * @param {string} viaje La nomenclatura del viaje, para los BL.
 * @returns {{aspecto: object, titulo: string, subtitulo: string, detalle: (string|undefined), destino: (object|null)}} La presentación.
 */
function presentarAviso(notificacion, viaje) {
  if (notificacion.tipo === "inspeccion") {
    return {
      aspecto: ASPECTO_TALLER,
      titulo: `Nueva inspección ${notificacion.nomenclatura}`,
      subtitulo: `${notificacion.lado === UNIDAD.CAJA ? "Caja" : "Camión"}${notificacion.unidad ? ` ${notificacion.unidad}` : ""} · ${notificacion.operador}`,
      destino: { ruta: `/mantenimiento?pestana=inspecciones&lado=${notificacion.lado}` },
    }
  }

  if (notificacion.tipo) {
    return {
      aspecto: ASPECTO_POR_TIPO[notificacion.tipo] ?? ASPECTO_BL,
      titulo: notificacion.titulo,
      subtitulo: notificacion.subtitulo,
      detalle: notificacion.detalle,
      destino: notificacion.destino ?? null,
    }
  }

  return {
    aspecto: ASPECTO_BL,
    titulo: "BL Firmado",
    subtitulo: viaje,
    destino: notificacion.trip_id ? { ruta: `/edit-trip/${notificacion.trip_id}` } : null,
  }
}

/**
 * Una notificación dentro del panel.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.notificacion La notificación a mostrar.
 * @param {string} props.viaje La nomenclatura del viaje, o el mensaje si no es de un viaje.
 * @param {boolean} props.leida Si la persona ya la vio.
 * @param {Function} props.onAbrir Qué hacer al tocarla; recibe el destino del aviso.
 * @param {Function} props.onQuitar Qué hacer al tocar la ✕: quitarla de la campana.
 * @returns {object} El renglón renderizado.
 */
function Renglon({ notificacion, viaje, leida, onAbrir, onQuitar }) {
  const { aspecto, titulo, subtitulo, detalle, destino } = presentarAviso(notificacion, viaje)
  const Icono = aspecto.icono

  return (
    <ListItemButton
      onClick={() => onAbrir(destino)}
      sx={{
        px: 2.5,
        py: 1.25,
        alignItems: "flex-start",
        bgcolor: leida ? "transparent" : COLOR.INFO_FONDO,
        "&:hover": { bgcolor: COLOR.LIENZO },
        "&:hover .quitar-notificacion": { opacity: 1 },
      }}
    >
      <ListItemAvatar sx={{ minWidth: 44 }}>
        <Avatar sx={{ bgcolor: aspecto.fondo, color: aspecto.texto, width: 36, height: 36 }}>
          <Icono fontSize="small" />
        </Avatar>
      </ListItemAvatar>

      <ListItemText
        sx={{ minWidth: 0 }}
        primary={
          <Typography variant="body2" fontWeight={800} color={COLOR.TINTA}>
            {titulo}
          </Typography>
        }
        secondary={
          <>
            <Typography component="span" variant="caption" color={COLOR.APAGADO} noWrap sx={{ display: "block" }}>
              {subtitulo}
            </Typography>
            {detalle ? (
              <Typography component="span" variant="caption" color={COLOR.APAGADO} sx={{ display: "block", opacity: 0.8 }}>
                {detalle}
              </Typography>
            ) : null}
          </>
        }
      />

      <Box sx={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 0.5, ml: 1 }}>
        <Typography variant="caption" color={COLOR.APAGADO} whiteSpace="nowrap">
          {tiempoRelativo(notificacion.created_at)}
        </Typography>
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
          {!leida && <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: COLOR.INFO }} />}
          <IconButton
            className="quitar-notificacion"
            size="small"
            title="Quitar de la campana"
            onClick={(evento) => {
              evento.stopPropagation()
              onQuitar()
            }}
            sx={{ p: 0.25, opacity: 0, transition: "opacity .15s", color: COLOR.APAGADO, "&:focus-visible": { opacity: 1 } }}
          >
            <CloseIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Box>
      </Box>
    </ListItemButton>
  )
}

/**
 * La campana de notificaciones del encabezado.
 *
 * Enseña lo que ya trae la consulta de notificaciones —la misma que usa el
 * aviso emergente— agrupado por día, con el contador de lo que falta por leer.
 * Solo da por leída la notificación que se abre con un clic.
 *
 * @returns {object} La campana renderizada.
 */
export function CampanaNotificaciones() {
  const navigate = useNavigate()
  const [ancla, setAncla] = useState(null)
  const {
    notificaciones, grupos, sinLeer, leidas, filtro, setFiltro, estaLeida, viajeDe, marcarLeida, ocultar,
    marcarTodasLeidas, limpiarLeidas, devolverOcultas, puedeAdministrar, refrescar,
  } = useCampanaNotificaciones()
  const [limpiadas, setLimpiadas] = useState(null)
  const temporizador = useRef(null)

  useEffect(() => () => clearTimeout(temporizador.current), [])

  const limpiar = () => {
    const ids = limpiarLeidas()
    if (ids.length === 0) return
    setLimpiadas(ids)
    clearTimeout(temporizador.current)
    temporizador.current = setTimeout(() => setLimpiadas(null), DESHACER_MS)
  }

  const deshacer = () => {
    devolverOcultas(limpiadas)
    setLimpiadas(null)
    clearTimeout(temporizador.current)
  }

  const irADestino = (destino) => {
    if (destino.pestanaViajes !== undefined) {
      useViajesFiltrosStore.getState().set({ tabValue: destino.pestanaViajes, page: 0 })
    }
    navigate(destino.ruta)
  }

  useEffect(() => {
    const presentadas = notificaciones.map((notificacion) => ({
      ...presentarAviso(notificacion, viajeDe(notificacion)),
      id: notificacion.id,
      tipo: notificacion.tipo || "bl",
      created_at: notificacion.created_at,
      leida: estaLeida(notificacion),
    }))
    useAvisosPublicados.getState().publicar(presentadas, (aviso) => {
      marcarLeida(aviso)
      if (aviso.destino) irADestino(aviso.destino)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notificaciones, estaLeida, viajeDe, marcarLeida])

  const cerrar = () => {
    setAncla(null)
  }

  const irA = (ruta) => {
    cerrar()
    navigate(ruta)
  }

  return (
    <>
      <IconButton
        onClick={(evento) => {
          setAncla(evento.currentTarget)
          refrescar()
        }}
        sx={{ color: COLOR.TINTA }}
      >
        <Badge badgeContent={sinLeer} color="primary">
          <NotificationsNoneIcon />
        </Badge>
      </IconButton>

      <Popover
        open={Boolean(ancla)}
        anchorEl={ancla}
        onClose={cerrar}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{ paper: { sx: { width: 400, maxHeight: 560, mt: 1, borderRadius: 3 } } }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            px: 2.5,
            pt: 2,
            pb: 1.5,
          }}
        >
          <Typography variant="subtitle1" fontWeight={800} color={COLOR.TINTA}>
            Notificaciones
          </Typography>
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
            {puedeAdministrar && (
              <Button
                size="small"
                startIcon={<SettingsIcon fontSize="small" />}
                onClick={() => irA("/notifications-manager")}
                sx={{ textTransform: "none", fontWeight: 700, color: COLOR.TEXTO_SUAVE, borderRadius: 2 }}
              >
                Administrar
              </Button>
            )}
            <IconButton size="small" onClick={cerrar}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </Box>
        </Box>

        <Pestanas valor={filtro} onChange={setFiltro} pestanas={PESTANAS} sx={{ mx: 2.5, mb: 1 }} />

        <Box sx={{ maxHeight: 400, overflowY: "auto" }}>
          {grupos.length === 0 && (
            <Typography
              variant="body2"
              color={COLOR.APAGADO}
              sx={{ px: 2.5, py: 4, textAlign: "center" }}
            >
              {filtro === FILTRO_CAMPANA.NO_LEIDAS ? "Estás al día" : "No hay notificaciones"}
            </Typography>
          )}

          {grupos.map(({ etiqueta, notificaciones }) => (
            <Box key={etiqueta}>
              <Typography
                variant="caption"
                sx={{ px: 2.5, pt: 1.5, pb: 0.5, display: "block", color: COLOR.APAGADO, fontWeight: 700 }}
              >
                {etiqueta}
              </Typography>

              <List disablePadding>
                {notificaciones.map((notificacion) => (
                  <Renglon
                    key={notificacion.id}
                    notificacion={notificacion}
                    viaje={viajeDe(notificacion)}
                    leida={estaLeida(notificacion)}
                    onQuitar={() => ocultar(notificacion)}
                    onAbrir={(destino) => {
                      marcarLeida(notificacion)
                      if (!destino) {
                        cerrar()
                        return
                      }
                      cerrar()
                      irADestino(destino)
                    }}
                  />
                ))}
              </List>
              <Divider />
            </Box>
          ))}
        </Box>

        {(notificaciones.length > 0 || limpiadas) && (
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 1,
              px: 1.5,
              py: 1,
              borderTop: `1px solid ${COLOR.BORDE}`,
              bgcolor: COLOR.CABECERA,
            }}
          >
            {limpiadas ? (
              <>
                <Typography variant="body2" color={COLOR.TEXTO_SUAVE} sx={{ pl: 1 }}>
                  {limpiadas.length === 1 ? "Se quitó 1 leída." : `Se quitaron ${limpiadas.length} leídas.`}
                </Typography>
                <Button size="small" onClick={deshacer} sx={{ ...BOTON_PIE_SX, color: COLOR.INFO }}>
                  Deshacer
                </Button>
              </>
            ) : (
              <>
                <Button
                  size="small"
                  startIcon={<DoneAllIcon fontSize="small" />}
                  disabled={sinLeer === 0}
                  onClick={marcarTodasLeidas}
                  sx={{ ...BOTON_PIE_SX, color: COLOR.INFO }}
                >
                  Marcar todo como leído
                </Button>
                <Button
                  size="small"
                  startIcon={<ClearAllIcon fontSize="small" />}
                  disabled={leidas === 0}
                  onClick={limpiar}
                  sx={{ ...BOTON_PIE_SX, color: COLOR.TEXTO_SUAVE }}
                >
                  Limpiar leídas{leidas > 0 ? ` (${leidas})` : ""}
                </Button>
              </>
            )}
          </Box>
        )}
      </Popover>
    </>
  )
}
