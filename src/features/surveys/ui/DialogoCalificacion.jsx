import { useState } from "react"
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from "../../../shared/ui/piezas"
import { ArrowBack as ArrowBackIcon } from "../../../shared/ui/iconos"

import { ejesParaRadar, etiquetaNivel, fechaUtcLocal, usePerfilCalificacion } from "../../../entities/survey"
import { formatoCalificacion } from "../../../shared/lib/calificacion"
import {
  CARD_SX,
  CELL_MUTED_SX,
  CELL_STRONG_SX,
  CELL_SX,
  CHIP_SX,
  ChipCalificacion,
  DIALOG_ACTIONS_SX,
  DIALOG_CONTENT_SX,
  DIALOG_PAPER_SX,
  DIALOG_TITLE_SX,
  EstadoError,
  GraficaRadar,
  HEADER_CELL_SX,
  HEADER_ROW_SX,
  PAGE_OVERLINE_SX,
  SECTION_TITLE_SX,
} from "../../../shared/ui"
import { COLOR } from "../../../shared/ui/tokens"

const NUMERO_SX = { fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }

function ListaEvaluaciones({ perfil }) {
  return (
    <Table size="small">
      <TableHead>
        <TableRow sx={HEADER_ROW_SX}>
          <TableCell sx={HEADER_CELL_SX}>Viaje</TableCell>
          <TableCell sx={HEADER_CELL_SX}>Encuestas</TableCell>
          <TableCell sx={HEADER_CELL_SX} align="right">
            Puntos
          </TableCell>
          <TableCell sx={HEADER_CELL_SX} align="right">
            Calificación
          </TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {perfil.evaluaciones.map((e) => (
          <TableRow key={e.contexto_id} hover>
            <TableCell>
              <Typography variant="body2" sx={{ ...CELL_STRONG_SX, whiteSpace: "nowrap" }}>
                {e.contexto ?? `#${e.contexto_id}`}
              </Typography>
              <Typography variant="caption" sx={CELL_MUTED_SX}>
                {fechaUtcLocal(e.fecha)}
              </Typography>
            </TableCell>
            <TableCell>
              <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                {e.encuestas.map((nombre) => (
                  <Chip key={nombre} size="small" label={nombre} sx={CHIP_SX} />
                ))}
              </Stack>
            </TableCell>
            <TableCell align="right" sx={{ ...CELL_SX, ...NUMERO_SX }}>
              {formatoCalificacion(e.obtenidos)} / {formatoCalificacion(e.posibles)}
            </TableCell>
            <TableCell align="right">
              <ChipCalificacion valor={e.calificacion} base={perfil.base} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function ListaDeEje({ eje }) {
  return (
    <Table size="small">
      <TableHead>
        <TableRow sx={HEADER_ROW_SX}>
          <TableCell sx={HEADER_CELL_SX}>Viaje</TableCell>
          <TableCell sx={HEADER_CELL_SX}>Fecha</TableCell>
          <TableCell sx={HEADER_CELL_SX}>Desglose</TableCell>
          <TableCell sx={HEADER_CELL_SX} align="right">
            {eje.categoria} (1 a 5)
          </TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {eje.valores.length === 0 ? (
          <TableRow>
            <TableCell colSpan={4} align="center" sx={{ color: COLOR.TENUE, py: 3 }}>
              Sin respuestas en esta categoría.
            </TableCell>
          </TableRow>
        ) : (
          eje.valores.map((v) => (
            <TableRow key={v.contexto_id} hover>
              <TableCell sx={{ ...CELL_STRONG_SX, whiteSpace: "nowrap" }}>{v.contexto ?? `#${v.contexto_id}`}</TableCell>
              <TableCell sx={{ ...CELL_MUTED_SX, whiteSpace: "nowrap" }}>{fechaUtcLocal(v.fecha)}</TableCell>
              <TableCell>
                <Stack spacing={0.25}>
                  {(v.desglose ?? []).map((d) => (
                    <Typography key={d.encuesta} variant="caption" color={COLOR.TEXTO} sx={{ whiteSpace: "nowrap" }}>
                      {d.encuesta}: <b>{d.etiqueta}</b> ({formatoCalificacion(d.valor)})
                    </Typography>
                  ))}
                </Stack>
              </TableCell>
              <TableCell align="right" sx={{ ...CELL_SX, ...NUMERO_SX }}>
                <b>{formatoCalificacion(v.promedio)}</b> · {etiquetaNivel(v.promedio)}
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  )
}

function ListaIncompletas({ incompletas }) {
  return (
    <Box sx={{ ...CARD_SX, bgcolor: COLOR.BLANCO, p: 0, overflow: "hidden", mt: 3 }}>
      <Box sx={{ px: 2, py: 1.5, borderBottom: `1px solid ${COLOR.BORDE}` }}>
        <Typography variant="subtitle2" sx={SECTION_TITLE_SX}>
          Viajes incompletos
        </Typography>
        <Typography variant="caption" color={COLOR.APAGADO}>
          Les falta una encuesta; no cuentan para la calificación hasta que tengan las dos.
        </Typography>
      </Box>
      <Box sx={{ overflowX: "auto" }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={HEADER_ROW_SX}>
              <TableCell sx={HEADER_CELL_SX}>Viaje</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Contestada</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Falta</TableCell>
              <TableCell sx={HEADER_CELL_SX} align="right">
                Puntos
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {incompletas.map((e) => (
              <TableRow key={e.contexto_id} hover>
                <TableCell>
                  <Typography variant="body2" sx={{ ...CELL_STRONG_SX, whiteSpace: "nowrap" }}>
                    {e.contexto ?? `#${e.contexto_id}`}
                  </Typography>
                  <Typography variant="caption" sx={CELL_MUTED_SX}>
                    {fechaUtcLocal(e.fecha)}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                    {e.encuestas.map((nombre) => (
                      <Chip key={nombre} size="small" label={nombre} sx={CHIP_SX} />
                    ))}
                  </Stack>
                </TableCell>
                <TableCell>
                  <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                    {e.faltan.map((nombre) => (
                      <Chip key={nombre} size="small" label={nombre} variant="outlined" color="warning" />
                    ))}
                  </Stack>
                </TableCell>
                <TableCell align="right" sx={{ ...CELL_MUTED_SX, ...NUMERO_SX }}>
                  {formatoCalificacion(e.obtenidos)} / {formatoCalificacion(e.posibles)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Box>
    </Box>
  )
}

function Contenido({ perfil }) {
  const [eje, setEje] = useState(null)
  const ejeElegido = perfil.ejes.find((e) => e.categoria_id === eje) ?? null

  const incompletas = perfil.incompletas ?? []

  if (perfil.evaluaciones.length === 0) {
    return (
      <>
        <Alert severity="info">
          {incompletas.length > 0
            ? "Este operador todavía no tiene viajes con las dos encuestas contestadas."
            : "Este operador todavía no tiene encuestas contestadas."}
        </Alert>
        {incompletas.length > 0 && <ListaIncompletas incompletas={incompletas} />}
      </>
    )
  }

  return (
    <>
      <Stack direction={{ xs: "column", md: "row" }} spacing={3} alignItems="flex-start">
        <Box sx={{ ...CARD_SX, bgcolor: COLOR.BLANCO, width: { xs: "100%", md: "40%" }, flexShrink: 0 }}>
          <Typography variant="subtitle2" sx={SECTION_TITLE_SX}>
            Por categoría (1 a 5)
          </Typography>
          <Typography variant="caption" color={COLOR.APAGADO}>
            Toca una punta para ver las calificaciones que la forman.
          </Typography>
          <GraficaRadar
            ejes={ejesParaRadar(perfil.ejes)}
            seleccionado={eje}
            onSeleccionar={setEje}
            etiqueta="Calificación por categoría"
          />
        </Box>

        <Box sx={{ ...CARD_SX, bgcolor: COLOR.BLANCO, p: 0, overflow: "hidden", flex: 1, width: "100%" }}>
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            sx={{ px: 2, py: 1.5, borderBottom: `1px solid ${COLOR.BORDE}` }}
          >
            <Typography variant="subtitle2" sx={SECTION_TITLE_SX}>
              {ejeElegido
                ? `${ejeElegido.categoria} · ${formatoCalificacion(ejeElegido.promedio)} (${etiquetaNivel(ejeElegido.promedio)})`
                : "Evaluaciones que forman la calificación"}
            </Typography>
            {ejeElegido && (
              <Button size="small" startIcon={<ArrowBackIcon />} onClick={() => setEje(null)} sx={{ textTransform: "none" }}>
                Todas
              </Button>
            )}
          </Stack>
          <Box sx={{ overflowX: "auto" }}>{ejeElegido ? <ListaDeEje eje={ejeElegido} /> : <ListaEvaluaciones perfil={perfil} />}</Box>
        </Box>
      </Stack>
      {incompletas.length > 0 && <ListaIncompletas incompletas={incompletas} />}
    </>
  )
}

/**
 * El detalle de la calificación de un operador.
 *
 * Muestra la calificación (promedio de sus últimos viajes con todas las encuestas),
 * un radar con el promedio 1–5 de cada categoría y la lista de esas evaluaciones.
 * Tocar una punta cambia la lista por los valores que forman ese punto. Los viajes a
 * los que les falta una encuesta se listan aparte y no cuentan.
 *
 * @param {object} props Propiedades del componente.
 * @param {?number} props.sujetoId El operador; `null` lo cierra.
 * @param {string} [props.nombre] Su nombre, mientras carga.
 * @param {Function} props.onCerrar Cierra el diálogo.
 * @returns {object} El diálogo.
 */
export function DialogoCalificacion({ sujetoId, nombre, onCerrar }) {
  const perfil = usePerfilCalificacion(sujetoId)
  const datos = perfil.data

  return (
    <Dialog open={Boolean(sujetoId)} onClose={onCerrar} maxWidth="lg" fullWidth PaperProps={{ sx: DIALOG_PAPER_SX }}>
      <DialogTitle sx={DIALOG_TITLE_SX}>
        <Typography sx={PAGE_OVERLINE_SX}>Calificación del operador</Typography>
        <Stack direction="row" alignItems="baseline" spacing={2} flexWrap="wrap">
          <Typography variant="h6" sx={SECTION_TITLE_SX}>
            {datos?.sujeto || nombre}
          </Typography>
          {datos?.calificacion !== null && datos?.calificacion !== undefined && (
            <Typography variant="h6" sx={{ ...SECTION_TITLE_SX, fontVariantNumeric: "tabular-nums" }}>
              {formatoCalificacion(datos.calificacion)}{" "}
              <Typography component="span" color={COLOR.APAGADO}>
                / {datos.base}
              </Typography>
            </Typography>
          )}
        </Stack>
        {datos && (
          <Typography variant="body2" color={COLOR.APAGADO}>
            Promedio de sus últimos {datos.evaluaciones.length} de {datos.ventana} viajes con las dos encuestas (Antes + Después).
          </Typography>
        )}
      </DialogTitle>

      <DialogContent sx={DIALOG_CONTENT_SX}>
        {perfil.error && <EstadoError error={perfil.error} onReintentar={perfil.refetch} compacto />}
        {perfil.isLoading && (
          <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
            <CircularProgress />
          </Box>
        )}
        {datos && <Contenido key={sujetoId} perfil={datos} />}
      </DialogContent>

      <DialogActions sx={DIALOG_ACTIONS_SX}>
        <Button onClick={onCerrar} color="inherit">
          Cerrar
        </Button>
      </DialogActions>
    </Dialog>
  )
}
