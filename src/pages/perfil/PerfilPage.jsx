import { useState } from "react"
import {
  Avatar, Box, Button, Chip, CircularProgress, IconButton, Paper, Stack, Tooltip, Typography,
} from "@mui/material"
import BadgeOutlinedIcon from "@mui/icons-material/BadgeOutlined"
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined"
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined"
import ContentCopyIcon from "@mui/icons-material/ContentCopy"
import LogoutIcon from "@mui/icons-material/Logout"
import ComputerOutlinedIcon from "@mui/icons-material/ComputerOutlined"
import { version } from "../../../package.json"
import { antiguedad, fechaLarga, gestionaAccesos, iniciales, nombreDeRol, useMiPerfil } from "../../entities/user"
import { GESTOR_ACCESOS_DRIVERS } from "../../config/menuConfig"
import { API_BASE } from "../../shared/config/env"
import {
  CARD_SX, CHIP_INFO_SX, CHIP_SX, COLOR, GHOST_BTN_SX, PAGE_OVERLINE_SX, PAGE_SHELL_SX, SECTION_LABEL_SX, TINTE,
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

const SIN_CAPTURAR = "Sin capturar"

const Renglon = ({ etiqueta, children, ayuda }) => (
  <Box
    sx={{
      display: "grid", gridTemplateColumns: { xs: "1fr", sm: "180px minmax(0, 1fr)" }, gap: { xs: 0.25, sm: 2 },
      alignItems: "center", py: 1.5, borderTop: `1px solid ${COLOR.RELLENO}`, "&:first-of-type": { borderTop: "none" },
    }}
  >
    <Typography sx={{ ...SECTION_LABEL_SX, textTransform: "uppercase" }}>{etiqueta}</Typography>
    <Box sx={{ minWidth: 0 }}>
      {children}
      {ayuda && <Typography variant="caption" color={COLOR.TENUE} sx={{ display: "block" }}>{ayuda}</Typography>}
    </Box>
  </Box>
)

const Valor = ({ children, vacio }) => (
  <Typography variant="body2" fontWeight={vacio ? 500 : 700} color={vacio ? COLOR.TENUE : COLOR.TINTA} sx={{ wordBreak: "break-word" }}>
    {children}
  </Typography>
)

const Contrasena = ({ valor }) => {
  const [visible, setVisible] = useState(false)
  const [copiada, setCopiada] = useState(false)
  if (!valor) return <Valor vacio>No disponible</Valor>

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(valor)
      setCopiada(true)
      setTimeout(() => setCopiada(false), 1500)
    } catch {
      setCopiada(false)
    }
  }

  return (
    <Stack direction="row" alignItems="center" spacing={0.5}>
      <Typography
        variant="body2" fontWeight={700} color={COLOR.TINTA}
        sx={{ fontFamily: visible ? "inherit" : "monospace", letterSpacing: visible ? 0 : "0.15em", wordBreak: "break-all" }}
      >
        {visible ? valor : "•".repeat(Math.min(Math.max(valor.length, 8), 16))}
      </Typography>
      <Tooltip title={visible ? "Ocultar" : "Mostrar"}>
        <IconButton size="small" onClick={() => setVisible((v) => !v)} aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}>
          {visible ? <VisibilityOffOutlinedIcon fontSize="small" /> : <VisibilityOutlinedIcon fontSize="small" />}
        </IconButton>
      </Tooltip>
      {visible && (
        <Tooltip title={copiada ? "Copiada" : "Copiar"}>
          <IconButton size="small" onClick={copiar} aria-label="Copiar contraseña">
            <ContentCopyIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>
      )}
    </Stack>
  )
}

const DatosCuenta = ({ user, rol }) => {
  const { data: perfil, isLoading, isError } = useMiPerfil()
  const datos = perfil ?? {}
  const fecha = fechaLarga(datos.fecha_ingreso)
  const tiempo = antiguedad(datos.fecha_ingreso)

  return (
    <Tarjeta
      icono={<BadgeOutlinedIcon fontSize="small" />}
      tinte={TINTE.INDIGO.fondo}
      color={TINTE.INDIGO.texto}
      titulo="Datos de la cuenta"
      subtitulo="El correo y la fecha de entrada los captura quien administra el Gestor de accesos"
    >
      {isLoading ? (
        <CircularProgress size={20} sx={{ alignSelf: "center", my: 2 }} />
      ) : (
        <Box>
          <Renglon etiqueta="Nombre"><Valor>{datos.name || user?.name || "Sin nombre"}</Valor></Renglon>
          <Renglon etiqueta="Correo de la empresa">
            {datos.correo ? (
              <Typography component="a" href={`mailto:${datos.correo}`} variant="body2" fontWeight={700} sx={{ color: COLOR.INFO, textDecoration: "none", wordBreak: "break-all", "&:hover": { textDecoration: "underline" } }}>
                {datos.correo}
              </Typography>
            ) : <Valor vacio>{SIN_CAPTURAR}</Valor>}
          </Renglon>
          <Renglon etiqueta="Fecha de entrada" ayuda={tiempo ? `${tiempo} en IMA` : null}>
            <Valor vacio={!fecha}>{fecha || SIN_CAPTURAR}</Valor>
          </Renglon>
          <Renglon etiqueta="Contraseña"><Contrasena valor={datos.pass} /></Renglon>
          <Renglon etiqueta="Usuario"><Valor>{datos.user || user?.username || "—"}</Valor></Renglon>
          <Renglon etiqueta="Rol"><Valor>{rol}</Valor></Renglon>
          {isError && (
            <Typography variant="caption" color={COLOR.AVISO} sx={{ display: "block", mt: 1 }}>
              No se pudieron cargar el correo, la fecha de entrada ni la contraseña. Intenta más tarde.
            </Typography>
          )}
        </Box>
      )}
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
 * Datos de la cuenta (nombre, correo de la empresa, fecha de entrada, contraseña
 * oculta, usuario y rol) y la versión de la app. Se abre desde el menú de la cuenta
 * del encabezado. Solo lee: todo se cambia en el Gestor de accesos.
 *
 * @returns {object} La pantalla.
 */
export default function PerfilPage() {
  const user = useAuthStore((estado) => estado.user)
  const logout = useAuthStore((estado) => estado.logout)
  const permisos = useAuthStore((estado) => estado.userPermissions)
  const rol = nombreDeRol(user?.tipo_usuario, {
    gestionaAccesos: gestionaAccesos(permisos?.[GESTOR_ACCESOS_DRIVERS.featureKey]),
  })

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
            <Chip size="small" label={rol} sx={CHIP_INFO_SX} />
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

      <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 2fr) minmax(0, 1fr)" }, alignItems: "start" }}>
        <DatosCuenta user={user} rol={rol} />
        <Aplicacion />
      </Box>
    </Box>
  )
}
