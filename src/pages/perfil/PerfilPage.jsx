import { useState } from "react"
import {
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from "../../shared/ui/piezas"
import {
  BadgeOutlined as BadgeOutlinedIcon,
  VisibilityOutlined as VisibilityOutlinedIcon,
  VisibilityOffOutlined as VisibilityOffOutlinedIcon,
  ContentCopy as ContentCopyIcon,
  Logout as LogoutIcon,
  ComputerOutlined as ComputerOutlinedIcon,
  AspectRatio as AspectRatioIcon,
} from "../../shared/ui/iconos"
import { version } from "../../../package.json"
import { antiguedad, fechaLarga, iniciales, nombreDeRol, useMiPerfil } from "../../entities/user"
import { DialogoNovedades } from "../../features/novedades"
import { API_BASE } from "../../shared/config/env"
import { botonDeActualizacion, ejecutarActualizacion, puedeActualizar, useActualizacion } from "../../shared/lib/actualizacion"
import { TAMANOS, puedeCambiarZoom, useZoomApp } from "../../shared/lib/useZoomApp"
import {
  CARD_SX, CHIP_INFO_SX, CHIP_SX, COLOR, DARK_BTN_SX, GHOST_BTN_SX, CHIP_NEUTRO_SX, PAGE_SHELL_SX, SECTION_LABEL_SX, TINTE,
} from "../../shared/ui"
import { useAuthStore } from "../../entities/session"

const ICONO_SX = { width: 36, height: 36, borderRadius: 2, display: "grid", placeItems: "center", flexShrink: 0 }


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
        <Typography fontWeight={650} color={COLOR.TINTA}>{titulo}</Typography>
        {subtitulo && <Typography variant="caption" color={COLOR.APAGADO}>{subtitulo}</Typography>}
      </Box>
      {accion}
    </Stack>
    {children}
  </Paper>
)

const Dato = ({ etiqueta, valor }) => (
  <Box>
    <Typography sx={{ ...SECTION_LABEL_SX }}>{etiqueta}</Typography>
    <Typography variant="body2" fontWeight={600} color={COLOR.TINTA} sx={{ mt: 0.25 }}>{valor}</Typography>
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
    <Typography sx={{ ...SECTION_LABEL_SX }}>{etiqueta}</Typography>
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
        variant="body2" fontWeight={600} color={COLOR.TINTA}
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
      subtitulo="El correo y la fecha de entrada se administran en el Gestor de accesos"
    >
      {isLoading ? (
        <CircularProgress size={20} sx={{ alignSelf: "center", my: 2 }} />
      ) : (
        <Box>
          <Renglon etiqueta="Nombre"><Valor>{datos.name || user?.name || "Sin nombre"}</Valor></Renglon>
          <Renglon etiqueta="Correo de la empresa">
            {datos.correo ? (
              <Typography component="a" href={`mailto:${datos.correo}`} variant="body2" fontWeight={600} sx={{ color: COLOR.INFO, textDecoration: "none", wordBreak: "break-all", "&:hover": { textDecoration: "underline" } }}>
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

const Tamano = () => {
  const [zoom, cambiarZoom] = useZoomApp()
  const opciones = zoom === null || TAMANOS.includes(zoom) ? TAMANOS : [...TAMANOS, zoom].sort((a, b) => a - b)

  return (
    <Tarjeta
      icono={<AspectRatioIcon fontSize="small" />}
      tinte={COLOR.INFO_FONDO}
      color={COLOR.INFO}
      titulo="Tamaño de la app"
      subtitulo="Un tamaño menor muestra más información a la vez"
    >
      {puedeCambiarZoom() ? (
        <>
          <Box role="group" aria-label="Tamaño de la app" sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 1 }}>
            {opciones.map((tamano) => (
              <Button
                key={tamano}
                size="small"
                variant={tamano === zoom ? 'contained' : 'outlined'}
                aria-pressed={tamano === zoom}
                onClick={() => cambiarZoom(tamano)}
                sx={tamano === zoom ? { ...DARK_BTN_SX, py: 0.6, px: 0.5, minWidth: 0 } : { ...GHOST_BTN_SX, py: 0.6, px: 0.5, minWidth: 0 }}
              >
                {tamano}%
              </Button>
            ))}
          </Box>
          <Typography variant="caption" color={COLOR.APAGADO}>Se guarda para tu usuario en esta computadora.</Typography>
        </>
      ) : (
        <Typography variant="body2" color={COLOR.APAGADO}>Se elige en la app instalada. En el navegador usa Ctrl y + o −.</Typography>
      )}
    </Tarjeta>
  )
}

const Aplicacion = () => {
  const [verNovedades, setVerNovedades] = useState(false)
  const actualizacion = useActualizacion()
  const boton = botonDeActualizacion(actualizacion)
  const destacar = boton.accion === 'descargar' || boton.accion === 'instalar'

  return (
    <Tarjeta
      icono={<ComputerOutlinedIcon fontSize="small" />}
      tinte={COLOR.RELLENO}
      color={COLOR.TEXTO}
      titulo="Aplicación"
    >
      <Stack direction="row" spacing={4} flexWrap="wrap" useFlexGap>
        <Dato etiqueta="Versión" valor={version} />
        <Dato etiqueta="Servidor" valor={servidor()} />
      </Stack>
      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
        <Button variant="outlined" size="small" onClick={() => setVerNovedades(true)} sx={BOTON_SECUNDARIO_SX}>
          Ver novedades
        </Button>
        {puedeActualizar() && (
          <Button
            variant={destacar ? 'contained' : 'outlined'}
            size="small"
            disabled={!boton.accion}
            onClick={() => ejecutarActualizacion(boton.accion)}
            sx={destacar ? { ...DARK_BTN_SX, py: 0.6, px: 1.75 } : BOTON_SECUNDARIO_SX}
          >
            {boton.texto}
          </Button>
        )}
      </Stack>
      {boton.nota && <Typography variant="caption" color={COLOR.APAGADO} role="status">{boton.nota}</Typography>}
      <DialogoNovedades open={verNovedades} onClose={() => setVerNovedades(false)} />
    </Tarjeta>
  )
}

/**
 * Mi perfil: la cuenta de quien tiene la sesión.
 *
 * Datos de la cuenta (nombre, correo de la empresa, fecha de entrada, contraseña
 * oculta, usuario y rol), el tamaño en que se ve la app y la versión con sus novedades. Se abre desde el menú de la cuenta
 * del encabezado. Los datos solo se leen: se cambian en el Gestor de accesos.
 *
 * @returns {object} La pantalla.
 */
export default function PerfilPage() {
  const user = useAuthStore((estado) => estado.user)
  const logout = useAuthStore((estado) => estado.logout)
  const rol = nombreDeRol(user?.tipo_usuario)

  return (
    <Box sx={PAGE_SHELL_SX}>
      <Paper
        elevation={0}
        sx={{
          mb: 3, p: { xs: 2.5, md: 3 }, borderRadius: 2, border: `1px solid ${COLOR.BORDE}`, bgcolor: COLOR.BLANCO,
          display: "flex", alignItems: { xs: "flex-start", sm: "center" }, gap: 2.5,
          flexDirection: { xs: "column", sm: "row" },
        }}
      >
        <Avatar sx={{ width: 64, height: 64, fontSize: "1.375rem", fontWeight: 600, borderRadius: 2, bgcolor: COLOR.ACCION_SUAVE, color: COLOR.ENLACE }}>
          {iniciales(user?.name)}
        </Avatar>
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography variant="h4" component="h1" fontWeight={650} letterSpacing="-0.02em" sx={{ lineHeight: 1.15 }}>
            {user?.name || "Sin nombre"}
          </Typography>
          <Stack direction="row" spacing={1} sx={{ mt: 1 }} flexWrap="wrap" useFlexGap>
            <Chip size="small" label={rol} sx={CHIP_INFO_SX} />
            {user?.id && <Chip size="small" label={`ID ${user.id}`} sx={CHIP_NEUTRO_SX} />}
          </Stack>
        </Box>
        <Button
          variant="outlined"
          startIcon={<LogoutIcon />}
          onClick={logout}
          sx={{
            textTransform: "none", fontWeight: 600, borderRadius: 2, color: COLOR.PELIGRO, borderColor: COLOR.BORDE_FUERTE,
            "&:hover": { bgcolor: COLOR.PELIGRO_FONDO, borderColor: COLOR.PELIGRO_BORDE },
          }}
        >
          Cerrar sesión
        </Button>
      </Paper>

      <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 2fr) minmax(0, 1fr)" }, alignItems: "start" }}>
        <DatosCuenta user={user} rol={rol} />
        <Stack spacing={3}>
          <Tamano />
          <Aplicacion />
        </Stack>
      </Box>
    </Box>
  )
}
