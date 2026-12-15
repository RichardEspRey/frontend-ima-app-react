import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  Avatar, Box, Button, Chip, CircularProgress, List, ListItemButton, ListItemText, Paper, Stack, Typography,
} from "@mui/material"
import ChevronRightIcon from "@mui/icons-material/ChevronRight"
import LogoutIcon from "@mui/icons-material/Logout"
import KeyOutlinedIcon from "@mui/icons-material/KeyOutlined"
import InsightsOutlinedIcon from "@mui/icons-material/InsightsOutlined"
import NotificationsNoneIcon from "@mui/icons-material/NotificationsNone"
import ComputerOutlinedIcon from "@mui/icons-material/ComputerOutlined"
import { version } from "../../../package.json"
import { SOLO_CON_PERMISO, menuItemsConfig } from "../../config/menuConfig"
import { formatoValorKpi, mesCorto, resumenKpi, textoMeta, useMisKpis } from "../../entities/kpi"
import { iniciales, permisosEncendidos, seccionesConAcceso } from "../../entities/user"
import { COLORES_ESTADO_KPI } from "../../features/kpis"
import {
  EVENTO_NOTIFICACIONES_LOCALES, contarOcultas, restaurarOcultas, useAvisosPublicados,
} from "../../features/notifications"
import { API_BASE } from "../../shared/config/env"
import {
  CARD_SX, CHIP_INFO_SX, CHIP_SX, COLOR, GHOST_BTN_SX, PAGE_OVERLINE_SX, PAGE_SHELL_SX, SECTION_LABEL_SX, describirError,
} from "../../shared/ui"
import { useAuthStore } from "../../store/useAuthStore"

const ICONO_SX = { width: 36, height: 36, borderRadius: 2, display: "grid", placeItems: "center", flexShrink: 0 }

const CHIP_CLARO_SX = { ...CHIP_SX, bgcolor: "rgba(255, 255, 255, 0.12)", color: COLOR.BLANCO, border: "1px solid rgba(255, 255, 255, 0.2)" }

const BOTON_SECUNDARIO_SX = { ...GHOST_BTN_SX, py: 0.6, px: 1.75 }

const servidor = () => {
  try {
    return new URL(API_BASE).host
  } catch {
    return API_BASE || "—"
  }
}

const Tarjeta = ({ icono, tinte, color, titulo, subtitulo, accion, children }) => (
  <Paper elevation={0} sx={{ ...CARD_SX, borderRadius: 3, display: "flex", flexDirection: "column", gap: 2 }}>
    <Stack direction="row" spacing={1.5} alignItems="center">
      <Box sx={{ ...ICONO_SX, bgcolor: tinte, color }}>{icono}</Box>
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography fontWeight={800} color={COLOR.TINTA}>{titulo}</Typography>
        {subtitulo && <Typography variant="caption" color={COLOR.APAGADO}>{subtitulo}</Typography>}
      </Box>
      {accion}
    </Stack>
    {children}
  </Paper>
)

const Dato = ({ etiqueta, valor }) => (
  <Box>
    <Typography sx={{ ...SECTION_LABEL_SX, textTransform: "uppercase" }}>{etiqueta}</Typography>
    <Typography variant="body2" fontWeight={700} color={COLOR.TINTA} sx={{ mt: 0.25 }}>{valor}</Typography>
  </Box>
)

const Accesos = ({ secciones, encendidos, onIr }) => (
  <Tarjeta
    icono={<KeyOutlinedIcon fontSize="small" />}
    tinte={COLOR.INFO_FONDO}
    color={COLOR.INFO}
    titulo="Tus accesos"
    subtitulo={`${secciones.length} ${secciones.length === 1 ? "sección" : "secciones"} · ${encendidos} ${encendidos === 1 ? "permiso" : "permisos"} encendidos`}
  >
    {secciones.length === 0 ? (
      <Typography variant="body2" color={COLOR.TENUE}>Todavía no tienes secciones asignadas.</Typography>
    ) : (
      <List disablePadding sx={{ mx: -1, maxHeight: 360, overflowY: "auto" }}>
        {secciones.map((s) => (
          <ListItemButton key={s.nombre} onClick={() => onIr(s.ruta)} sx={{ borderRadius: 2, py: 0.75 }}>
            <ListItemText
              primary={s.nombre}
              secondary={s.partes.length > 0 ? s.partes.join(" · ") : null}
              slotProps={{
                primary: { variant: "body2", fontWeight: 700, color: COLOR.TINTA },
                secondary: { variant: "caption", color: COLOR.TENUE, noWrap: true },
              }}
            />
            <ChevronRightIcon fontSize="small" sx={{ color: COLOR.BORDE_FUERTE }} />
          </ListItemButton>
        ))}
      </List>
    )}
    <Typography variant="caption" color={COLOR.TENUE}>
      Los accesos los reparte quien administra el Gestor de accesos.
    </Typography>
  </Tarjeta>
)

const Indicadores = ({ onIr }) => {
  const { data: kpis, isPending, error } = useMisKpis()

  let contenido
  if (isPending) {
    contenido = <CircularProgress size={20} sx={{ alignSelf: "center", my: 2 }} />
  } else if (error) {
    contenido = <Typography variant="body2" color={COLOR.PELIGRO}>{describirError(error).mensaje}</Typography>
  } else if (!kpis?.length) {
    contenido = <Typography variant="body2" color={COLOR.TENUE}>No tienes indicadores asignados.</Typography>
  } else {
    contenido = (
      <Stack spacing={1}>
        {kpis.map((kpi) => {
          const { anterior } = resumenKpi(kpi)
          const color = COLORES_ESTADO_KPI[anterior?.estado ?? "sin_meta"]
          return (
            <Stack key={kpi.clave} direction="row" alignItems="center" spacing={1.5} sx={{ py: 0.5 }}>
              <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: color.barra, flexShrink: 0 }} />
              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <Typography variant="body2" fontWeight={700} color={COLOR.TINTA} noWrap>{kpi.nombre}</Typography>
                <Typography variant="caption" color={COLOR.TENUE}>{textoMeta(kpi)}</Typography>
              </Box>
              {anterior && (
                <Box sx={{ textAlign: "right" }}>
                  <Typography variant="body2" fontWeight={800} color={color.texto} sx={{ fontVariantNumeric: "tabular-nums" }}>
                    {formatoValorKpi(anterior.valor, kpi.decimales)} {kpi.unidad}
                  </Typography>
                  <Typography variant="caption" color={COLOR.TENUE}>{mesCorto(anterior.mes)}</Typography>
                </Box>
              )}
            </Stack>
          )
        })}
      </Stack>
    )
  }

  return (
    <Tarjeta
      icono={<InsightsOutlinedIcon fontSize="small" />}
      tinte={COLOR.EXITO_FONDO}
      color={COLOR.EXITO}
      titulo="Tus indicadores"
      subtitulo="El último mes cerrado de cada uno"
      accion={kpis?.length > 0 && (
        <Button size="small" onClick={() => onIr("/home")} sx={{ textTransform: "none", fontWeight: 700 }}>
          Ver en Inicio
        </Button>
      )}
    >
      {contenido}
    </Tarjeta>
  )
}

const Notificaciones = ({ userId }) => {
  const avisos = useAvisosPublicados((estado) => estado.avisos)
  const [ocultas, setOcultas] = useState(() => contarOcultas(userId))
  const [restauradas, setRestauradas] = useState(false)

  useEffect(() => {
    const releer = () => setOcultas(contarOcultas(userId))
    releer()
    window.addEventListener(EVENTO_NOTIFICACIONES_LOCALES, releer)
    return () => window.removeEventListener(EVENTO_NOTIFICACIONES_LOCALES, releer)
  }, [userId])

  const sinLeer = avisos.filter((a) => !a.leida).length

  return (
    <Tarjeta
      icono={<NotificationsNoneIcon fontSize="small" />}
      tinte={COLOR.AVISO_FONDO}
      color={COLOR.AVISO}
      titulo="Notificaciones"
      subtitulo="Lo leído y lo que quitas se guarda en esta computadora"
    >
      <Stack direction="row" spacing={4}>
        <Dato etiqueta="Sin leer" valor={sinLeer} />
        <Dato etiqueta="En la campana" valor={avisos.length} />
        <Dato etiqueta="Quitadas" valor={ocultas} />
      </Stack>
      <Stack direction="row" spacing={1.5} alignItems="center">
        <Button
          variant="outlined"
          size="small"
          disabled={ocultas === 0}
          onClick={() => {
            restaurarOcultas(userId)
            setRestauradas(true)
          }}
          sx={BOTON_SECUNDARIO_SX}
        >
          Volver a mostrar las que quité
        </Button>
        {restauradas && ocultas === 0 && (
          <Typography variant="caption" color={COLOR.EXITO} fontWeight={700}>Ya están otra vez en la campana.</Typography>
        )}
      </Stack>
    </Tarjeta>
  )
}

const Aplicacion = () => {
  const puedeBuscar = typeof window.electron?.checkForUpdates === "function"
  const [buscando, setBuscando] = useState(false)

  return (
    <Tarjeta
      icono={<ComputerOutlinedIcon fontSize="small" />}
      tinte={COLOR.RELLENO}
      color={COLOR.TEXTO}
      titulo="Aplicación"
      subtitulo="Lo que tiene instalado esta computadora"
    >
      <Stack direction="row" spacing={4} flexWrap="wrap" useFlexGap>
        <Dato etiqueta="Versión" valor={version} />
        <Dato etiqueta="Servidor" valor={servidor()} />
      </Stack>
      {puedeBuscar && (
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Button
            variant="outlined"
            size="small"
            onClick={() => {
              window.electron.checkForUpdates()
              setBuscando(true)
            }}
            sx={BOTON_SECUNDARIO_SX}
          >
            Buscar actualizaciones
          </Button>
          {buscando && (
            <Typography variant="caption" color={COLOR.APAGADO}>Si hay una versión nueva, te avisará.</Typography>
          )}
        </Stack>
      )}
    </Tarjeta>
  )
}

/**
 * Mi perfil: la cuenta de quien tiene la sesión.
 *
 * Datos de la cuenta, las secciones a las que entra, sus KPIs con el último mes
 * cerrado, sus notificaciones en esta computadora (con «Volver a mostrar las que
 * quité») y la versión de la app. Se abre con el nombre del encabezado. Solo lee:
 * la contraseña y los permisos se cambian en el Gestor de accesos.
 *
 * @returns {object} La pantalla.
 */
export default function PerfilPage() {
  const navigate = useNavigate()
  const user = useAuthStore((estado) => estado.user)
  const permisos = useAuthStore((estado) => estado.userPermissions)
  const logout = useAuthStore((estado) => estado.logout)

  const esAdmin = String(user?.tipo_usuario || "").toLowerCase() === "admin"
  const secciones = useMemo(
    () => seccionesConAcceso(menuItemsConfig, permisos, esAdmin, SOLO_CON_PERMISO),
    [permisos, esAdmin],
  )

  return (
    <Box sx={PAGE_SHELL_SX}>
      <Typography variant="overline" sx={PAGE_OVERLINE_SX}>Mi cuenta</Typography>

      <Paper
        elevation={0}
        sx={{
          mt: 1, mb: 3, p: { xs: 2.5, md: 3.5 }, borderRadius: 3, color: COLOR.BLANCO,
          background: `linear-gradient(135deg, ${COLOR.TINTA_CLARA} 0%, ${COLOR.TINTA} 100%)`,
          display: "flex", alignItems: { xs: "flex-start", sm: "center" }, gap: 2.5,
          flexDirection: { xs: "column", sm: "row" },
        }}
      >
        <Avatar sx={{ width: 72, height: 72, fontSize: "1.6rem", fontWeight: 800, bgcolor: COLOR.BLANCO, color: COLOR.TINTA }}>
          {iniciales(user?.name)}
        </Avatar>
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography variant="h4" fontWeight={800} letterSpacing="-0.02em" sx={{ lineHeight: 1.15 }}>
            {user?.name || "Sin nombre"}
          </Typography>
          <Stack direction="row" spacing={1} sx={{ mt: 1 }} flexWrap="wrap" useFlexGap>
            {user?.tipo_usuario && <Chip size="small" label={user.tipo_usuario} sx={CHIP_INFO_SX} />}
            {user?.username && <Chip size="small" label={`Usuario: ${user.username}`} sx={CHIP_CLARO_SX} />}
            {user?.id && <Chip size="small" label={`ID ${user.id}`} sx={CHIP_CLARO_SX} />}
          </Stack>
        </Box>
        <Button
          variant="outlined"
          startIcon={<LogoutIcon />}
          onClick={logout}
          sx={{
            textTransform: "none", fontWeight: 700, borderRadius: 2, color: COLOR.PELIGRO_BORDE, borderColor: "rgba(254, 202, 202, 0.4)",
            "&:hover": { bgcolor: "#ef4444", color: COLOR.BLANCO, borderColor: "#ef4444" },
          }}
        >
          Cerrar sesión
        </Button>
      </Paper>

      <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "1fr", lg: "repeat(2, minmax(0, 1fr))" }, alignItems: "start" }}>
        <Accesos secciones={secciones} encendidos={permisosEncendidos(permisos)} onIr={navigate} />
        <Stack spacing={3}>
          <Indicadores onIr={navigate} />
          <Notificaciones userId={user?.id} />
          <Aplicacion />
        </Stack>
      </Box>
    </Box>
  )
}
