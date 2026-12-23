import {
  Box,
  Chip,
  Divider,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from "../../../shared/ui/piezas"
import { DeleteOutline as DeleteOutlineIcon } from "../../../shared/ui/iconos"
import { moneda } from "../../../shared/lib/formato"
import { totalDeConceptos } from "../../../entities/service-order"
import {
  CARD_SX,
  CHIP_INFO_SX,
  CHIP_OK_SX,
  CHIP_SX,
  CHIP_WARN_SX,
  COLOR,
  SECTION_LABEL_SX,
  TINTE,
} from "../../../shared/ui"

const LARGO_REPARACION = 100

const NUMERO_SX = { fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }

const CHIP_NEUTRO_SX = {
  ...CHIP_SX,
  bgcolor: COLOR.LIENZO,
  color: COLOR.TEXTO_SUAVE,
  border: `1px solid ${COLOR.BORDE}`,
}

const CHIP_MANUAL_SX = {
  ...CHIP_SX,
  bgcolor: TINTE.NARANJA.fondo,
  color: TINTE.NARANJA.texto,
  border: `1px solid ${TINTE.NARANJA.borde}`,
}

const CHIP_GASTO_SX = { ...CHIP_OK_SX, height: 20, fontSize: "0.72rem" }

const CHIP_ESTATUS = { abierta: CHIP_WARN_SX, pendiente: CHIP_INFO_SX, completado: CHIP_OK_SX }

const ORIGEN_MANUAL = "Pendiente registrado manualmente"

/**
 * El importe de un concepto: cantidad por costo, o el subtotal que ya traiga.
 *
 * @param {object} detalle El concepto.
 * @returns {number} El importe.
 */
const importe = (detalle) => detalle.subtotal ?? detalle.cantidad * detalle.costo

/**
 * El chip del estatus de una orden o de un servicio, con el mismo color que en la lista.
 *
 * @param {object} props Propiedades del componente.
 * @param {string} [props.estatus] Abierta, Pendiente o Completado.
 * @returns {object|null} El chip, o nada si no hay estatus.
 */
export function ChipEstatusOrden({ estatus }) {
  if (!estatus) return null
  return (
    <Chip
      size="small"
      label={estatus}
      sx={CHIP_ESTATUS[String(estatus).toLowerCase()] || CHIP_NEUTRO_SX}
    />
  )
}

/**
 * Los conceptos de un servicio, renglón por renglón, con la categoría y el gasto del que salieron.
 *
 * @param {object} props Propiedades del componente.
 * @param {Array.<object>} props.detalles Los conceptos, sin la mano de obra.
 * @param {Function} [props.onQuitar] Recibe el `uid` del concepto; sin él no se pueden quitar.
 * @returns {object} La lista renderizada.
 */
export function ConceptosDeServicio({ detalles, onQuitar }) {
  return (
    <Stack divider={<Box sx={{ borderTop: `1px dashed ${COLOR.BORDE}` }} />}>
      {detalles.map((detalle) => (
        <Stack
          key={detalle.uid}
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          spacing={1.5}
          sx={{ py: 1 }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Stack direction="row" spacing={1} alignItems="center">
              <Typography variant="body2" fontWeight={600} color={COLOR.TEXTO} noWrap title={detalle.descripcion}>
                {detalle.descripcion || "—"}
              </Typography>
              {detalle.id_gasto ? (
                <Chip size="small" label={`Gasto #${detalle.id_gasto}`} sx={CHIP_GASTO_SX} />
              ) : null}
            </Stack>
            <Typography variant="caption" color={COLOR.TENUE} sx={NUMERO_SX}>
              {detalle.tipo_detalle}
              {detalle.categoria ? ` · ${detalle.categoria}` : ""} · {detalle.cantidad} × {moneda(detalle.costo)}
            </Typography>
          </Box>
          <Stack direction="row" spacing={0.5} alignItems="center">
            <Typography variant="body2" fontWeight={600} color={COLOR.TINTA} sx={NUMERO_SX}>
              {moneda(importe(detalle))}
            </Typography>
            {onQuitar ? (
              <IconButton aria-label="Eliminar" size="small" color="error" onClick={() => onQuitar(detalle.uid)}>
                <DeleteOutlineIcon fontSize="small" />
              </IconButton>
            ) : null}
          </Stack>
        </Stack>
      ))}
    </Stack>
  )
}

/**
 * Los servicios que ya tiene la orden, una tarjeta por servicio y editables ahí mismo.
 *
 * Cada servicio dice de dónde salió —la inspección y su viaje, o la pendiente
 * levantada a mano— y enseña sus conceptos con la categoría y el gasto que los
 * pagó. Los conceptos no se editan aquí: vienen de un gasto que ya existe. Se
 * ve igual que el armado de una orden nueva en Reparaciones.
 *
 * @param {object} props Propiedades del componente.
 * @param {Array.<object>} props.servicios Los servicios, con `id_local`, `origen` y `detalles`.
 * @param {Function} props.onCambiar Recibe `(idLocal, cambios)`.
 * @param {Function} props.onQuitar Recibe el `idLocal` del servicio a quitar.
 * @returns {object} Las tarjetas renderizadas.
 */
export function ServiciosDeOrden({ servicios, onCambiar, onQuitar }) {
  if (servicios.length === 0) {
    return (
      <Paper elevation={0} sx={{ ...CARD_SX, bgcolor: COLOR.BLANCO, mb: 2, textAlign: "center", borderStyle: "dashed" }}>
        <Typography variant="body2" color={COLOR.TENUE}>
          La orden no tiene servicios.
        </Typography>
      </Paper>
    )
  }

  return servicios.map((servicio, indice) => {
    const totalConceptos = totalDeConceptos(servicio.detalles)
    const manoDeObra = servicio.costo_mano_obra || 0

    return (
      <Paper key={servicio.id_local} elevation={0} sx={{ ...CARD_SX, bgcolor: COLOR.BLANCO, mb: 2 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 1.5 }}>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <Typography variant="overline" sx={SECTION_LABEL_SX}>
              Servicio {indice + 1}
            </Typography>
            {servicio.origen ? (
              <Chip
                size="small"
                label={servicio.origen}
                sx={servicio.origen === ORIGEN_MANUAL ? CHIP_MANUAL_SX : CHIP_INFO_SX}
              />
            ) : null}
            <ChipEstatusOrden estatus={servicio.estatus} />
          </Stack>
          <IconButton aria-label="Eliminar" size="small" color="error" onClick={() => onQuitar(servicio.id_local)}>
            <DeleteOutlineIcon fontSize="small" />
          </IconButton>
        </Stack>

        <TextField
          label="Tipo de reparación"
          fullWidth
          size="small"
          multiline
          maxRows={3}
          value={servicio.tipo_reparacion || ""}
          onChange={(evento) =>
            onCambiar(servicio.id_local, {
              tipo_reparacion: evento.target.value.slice(0, LARGO_REPARACION),
            })
          }
          inputProps={{ maxLength: LARGO_REPARACION }}
          sx={{ mb: 2 }}
        />

        <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
          <TextField
            select
            label="Mantenimiento"
            size="small"
            sx={{ minWidth: 150 }}
            value={servicio.tipo_mantenimiento || ""}
            onChange={(evento) => onCambiar(servicio.id_local, { tipo_mantenimiento: evento.target.value })}
          >
            <MenuItem value="Correctivo">Correctivo</MenuItem>
            <MenuItem value="Preventivo">Preventivo</MenuItem>
          </TextField>
          <TextField
            select
            label="Mantenimiento realizado"
            size="small"
            sx={{ minWidth: 190 }}
            value={servicio.origen_servicio || ""}
            onChange={(evento) => onCambiar(servicio.id_local, { origen_servicio: evento.target.value })}
          >
            <MenuItem value="Interno">Interno</MenuItem>
            <MenuItem value="Externo">Externo</MenuItem>
          </TextField>
          <TextField
            label="Costo mano de obra"
            type="number"
            size="small"
            sx={{ minWidth: 170 }}
            value={servicio.costo_mano_obra || ""}
            onChange={(evento) =>
              onCambiar(servicio.id_local, { costo_mano_obra: Number(evento.target.value) || 0 })
            }
            InputProps={{ startAdornment: <Typography sx={{ mr: 0.5, color: COLOR.TENUE }}>$</Typography> }}
          />
        </Stack>

        {servicio.detalles.length > 0 ? (
          <>
            <Divider sx={{ my: 2 }} />
            <Typography variant="overline" sx={SECTION_LABEL_SX}>
              Conceptos ({servicio.detalles.length})
            </Typography>
            <ConceptosDeServicio detalles={servicio.detalles} />
          </>
        ) : null}

        <Box sx={{ textAlign: "right", mt: 1.5 }}>
          <Typography variant="caption" color={COLOR.APAGADO} sx={NUMERO_SX}>
            Mano de obra {moneda(manoDeObra)}
            {totalConceptos > 0 ? ` · Conceptos ${moneda(totalConceptos)}` : ""}
          </Typography>
          <Typography fontWeight={650} color={COLOR.TINTA} sx={NUMERO_SX}>
            {moneda(manoDeObra + totalConceptos)}
          </Typography>
        </Box>
      </Paper>
    )
  })
}
