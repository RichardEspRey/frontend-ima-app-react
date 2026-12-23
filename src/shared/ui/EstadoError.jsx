import { useState } from "react"
import { Alert, Box, Button, Collapse, Divider, Paper, Stack, Typography } from "./piezas"
import {
  Refresh as RefreshIcon,
  ErrorOutline as ErrorOutlineIcon,
  HomeOutlined as HomeOutlinedIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
} from "./iconos"
import { ApiError, CAUSA_ERROR } from "../api/errors"
import { DARK_BTN_SX, GHOST_BTN_SX } from "./estilos"
import { BORDE, COLOR, RADIO } from "./tokens"

/**
 * Qué decirle a la persona según por qué falló la petición.
 *
 * El texto de un `ApiError` ya está escrito para leerse, así que se respeta. Lo
 * que se añade aquí es **qué puede hacer** al respecto, que es lo que un mensaje
 * de error suele omitir y es lo único que le sirve a quien lo lee.
 *
 * @readonly
 */
const SUGERENCIA = {
  [CAUSA_ERROR.RED]: "Revisa tu conexión e intenta de nuevo.",
  [CAUSA_ERROR.TIEMPO_AGOTADO]:
    "El servidor tardó demasiado en responder. Intenta de nuevo.",
  [CAUSA_ERROR.HTTP]: "Error del servidor. Intenta de nuevo más tarde.",
  [CAUSA_ERROR.RESPUESTA_INVALIDA]:
    "La respuesta del servidor no es válida. Si el problema continúa, contacta a soporte.",
  [CAUSA_ERROR.NEGOCIO]: null,
}

/**
 * Convierte cualquier cosa que se haya lanzado en un texto legible.
 *
 * Un `TypeError` de React dice "Cannot read properties of undefined", que no le
 * sirve a nadie que no esté leyendo el código. Ese texto no se tira —va al
 * detalle técnico— pero no es lo que se enseña.
 *
 * @param {*} error Lo que falló.
 * @returns {{titulo: string, mensaje: string, sugerencia: (string|null), tecnico: string}} Qué mostrar.
 */
export function describirError(error) {
  if (error instanceof ApiError) {
    return {
      titulo:
        error.causa === CAUSA_ERROR.NEGOCIO
          ? "No se pudo completar la operación"
          : "No se pudieron cargar los datos",
      mensaje: error.message,
      sugerencia: SUGERENCIA[error.causa] ?? null,
      tecnico: `${error.endpoint} · ${error.op} · ${error.causa}`,
    }
  }

  return {
    titulo: "Ocurrió un error inesperado",
    mensaje: "No se pudo mostrar esta sección.",
    sugerencia: null,
    tecnico: error?.stack ?? String(error),
  }
}

/**
 * El hueco que ocupa una sección cuando sus datos no llegaron.
 *
 * Reemplaza al patrón de hoy —o un `Alert` con el texto crudo del error, o nada
 * en absoluto— por algo que dice qué pasó, qué se puede hacer y ofrece el botón
 * para hacerlo. El detalle técnico está, pero plegado: le sirve a quien reporta
 * el fallo, no a quien solo quería ver la tabla.
 *
 * @param {object} props Propiedades del componente.
 * @param {*} props.error Lo que falló.
 * @param {Function} [props.onReintentar] Si se pasa, aparece el botón de reintentar.
 * @param {Function} [props.onInicio] Si se pasa, aparece la salida al inicio. Importa
 *   cuando el fallo es de la pantalla entera: reintentar puede volver a fallar, y sin una
 *   segunda salida la persona se queda encerrada.
 * @param {string} [props.titulo] Sobrescribe el título deducido del error.
 * @param {string} [props.mensaje] Sobrescribe la explicación deducida del error.
 * @param {string} [props.reporte] Texto para soporte; si se pasa, aparece «Copiar reporte».
 * @param {string} [props.textoReintentar] Texto del botón principal.
 * @param {string} [props.textoInicio] Texto del botón de salida.
 * @param {boolean} [props.compacto=false] Versión de una línea, para un panel pequeño.
 * @returns {object} El estado de error renderizado.
 *
 * @example
 * if (error) return <EstadoError error={error} onReintentar={refetch} />
 */
export function EstadoError({ error, onReintentar, onInicio, titulo, mensaje, reporte, textoReintentar = "Reintentar", textoInicio = "Ir al inicio", compacto = false }) {
  const [abierto, setAbierto] = useState(false)
  const [copiado, setCopiado] = useState(false)
  const info = describirError(error)

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(reporte)
      setCopiado(true)
    } catch {
      setAbierto(true)
    }
  }

  if (compacto) {
    return (
      <Alert
        severity="error"
        action={
          onReintentar && (
            <Button color="inherit" size="small" onClick={onReintentar}>
              Reintentar
            </Button>
          )
        }
      >
        {mensaje ?? info.mensaje}
      </Alert>
    )
  }

  return (
    <Paper
      role="alert"
      elevation={0}
      sx={{
        px: { xs: 3, md: 6 },
        py: { xs: 5, md: 7 },
        border: BORDE,
        borderRadius: `${RADIO.GRANDE}px`,
        textAlign: "center",
        maxWidth: 620,
        mx: "auto",
      }}
    >
      <Box
        sx={{
          width: 72,
          height: 72,
          mx: "auto",
          mb: 3,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: "50%",
          bgcolor: COLOR.PELIGRO_FONDO,
          border: `1px solid ${COLOR.PELIGRO_BORDE}`,
        }}
      >
        <ErrorOutlineIcon sx={{ fontSize: 36, color: COLOR.PELIGRO }} />
      </Box>

      <Typography variant="h5" sx={{ color: COLOR.TINTA, mb: 1.5 }}>
        {titulo ?? info.titulo}
      </Typography>

      <Typography variant="body1" sx={{ color: COLOR.TEXTO_SUAVE, lineHeight: 1.7 }}>
        {mensaje ?? info.mensaje}
      </Typography>

      {info.sugerencia && (
        <Typography
          variant="body2"
          sx={{ color: COLOR.APAGADO, mt: 1, lineHeight: 1.7 }}
        >
          {info.sugerencia}
        </Typography>
      )}

      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1.5}
        justifyContent="center"
        alignItems="center"
        sx={{ mt: 4 }}
      >
        {onReintentar && (
          <Button
            variant="contained"
            size="large"
            startIcon={<RefreshIcon />}
            onClick={onReintentar}
            sx={DARK_BTN_SX}
          >
            {textoReintentar}
          </Button>
        )}
        {onInicio && (
          <Button
            variant="outlined"
            size="large"
            startIcon={<HomeOutlinedIcon />}
            onClick={onInicio}
            sx={GHOST_BTN_SX}
          >
            {textoInicio}
          </Button>
        )}
        {reporte && (
          <Button variant="text" size="large" onClick={copiar} sx={{ color: COLOR.TEXTO_SUAVE }}>
            {copiado ? "Reporte copiado" : "Copiar reporte"}
          </Button>
        )}
      </Stack>

      {(reporte || error) && <Divider sx={{ mt: 4, mb: 2 }} />}

      {(reporte || error) && (
        <>
          <Button
            variant="text"
            size="small"
            onClick={() => setAbierto((v) => !v)}
            endIcon={abierto ? <ExpandLessIcon /> : <ExpandMoreIcon />}
            sx={{ color: COLOR.APAGADO, fontWeight: 600 }}
          >
            {abierto ? "Ocultar detalle técnico" : "Ver detalle técnico"}
          </Button>

          <Collapse in={abierto} unmountOnExit>
            <Box
              component="pre"
              sx={{
                mt: 2,
                p: 2.5,
                textAlign: "left",
                bgcolor: COLOR.RELLENO,
                border: BORDE,
                borderRadius: `${RADIO.NORMAL}px`,
                fontSize: "0.75rem",
                lineHeight: 1.6,
                color: COLOR.TEXTO_SUAVE,
                overflowX: "auto",
                whiteSpace: "pre-wrap",
                maxHeight: 260,
                overflowY: "auto",
              }}
            >
              {reporte ?? info.tecnico}
            </Box>
          </Collapse>
        </>
      )}
    </Paper>
  )
}
