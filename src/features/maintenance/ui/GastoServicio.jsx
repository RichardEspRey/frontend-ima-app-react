import {
  Box,
  Button,
  Divider,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from "../../../shared/ui/piezas"
import {
  DeleteOutline as DeleteOutlineIcon,
  Add as AddIcon,
  AttachFile as AttachFileIcon,
} from "../../../shared/ui/iconos"
import { COLOR, SECTION_LABEL_SX } from "../../../shared/ui"
import { conceptoEnBlanco, totalDeGasto } from "../model/orden"
import { ListaViva } from "../../../shared/ui/ListaViva"
import { useLlaves } from "../../../shared/ui/useLlaves"

const PAISES = [
  { valor: "MX", etiqueta: "México" },
  { valor: "US", etiqueta: "Estados Unidos" },
]

/**
 * Un concepto del gasto: qué se compró, de qué categoría y cuánto costó.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.concepto El concepto.
 * @param {Array.<object>} props.categorias Las categorías de mantenimiento.
 * @param {Function} props.onCambiar Recibe los cambios juntos.
 * @param {Function} props.onEliminar Quitar este concepto.
 * @returns {object} El renglón renderizado.
 */
function Concepto({ concepto, categorias, onCambiar, onEliminar }) {
  return (
    <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }} flexWrap="wrap" useFlexGap>
      <TextField
        select
        size="small"
        label="Categoría"
        required
        sx={{ width: 160 }}
        value={concepto.categoria}
        onChange={(evento) => onCambiar({ categoria: evento.target.value })}
      >
        {categorias.map((categoria) => (
          <MenuItem key={categoria.value} value={categoria.value}>
            {categoria.label}
          </MenuItem>
        ))}
      </TextField>

      <TextField
        size="small"
        label="Descripción"
        sx={{ flex: "1 1 180px" }}
        value={concepto.descripcion}
        onChange={(evento) => onCambiar({ descripcion: evento.target.value })}
      />
      <TextField
        size="small"
        label="Precio Unit."
        type="number"
        sx={{ width: 120 }}
        value={concepto.precio_unitario}
        onChange={(evento) => onCambiar({ precio_unitario: evento.target.value })}
      />
      <TextField
        size="small"
        label="Cant."
        type="number"
        sx={{ width: 90 }}
        value={concepto.cantidad}
        onChange={(evento) => onCambiar({ cantidad: evento.target.value })}
      />
      <IconButton aria-label="Eliminar" size="small" color="error" onClick={onEliminar}>
        <DeleteOutlineIcon fontSize="small" />
      </IconButton>
    </Stack>
  )
}

/**
 * Un gasto del taller dentro de un servicio.
 *
 * Lleva sus propios datos generales porque cada uno es un ticket distinto: un
 * servicio puede pagar la refacción en un lado y el consumible en otro. Lo que se
 * capture aquí se da de alta en el Administrador de Gastos tal cual.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.gasto El gasto.
 * @param {number} props.indice Su número dentro del servicio.
 * @param {Array.<object>} props.categorias Las categorías de mantenimiento.
 * @param {Function} props.onCambiar Recibe el gasto completo ya actualizado.
 * @param {Function} props.onEliminar Quitar este gasto.
 * @returns {object} La tarjeta renderizada.
 */
export function GastoServicio({
  gasto,
  indice,
  categorias,
  onCambiar,
  onEliminar,
}) {
  const cambiar = (campo, valor) => onCambiar({ ...gasto, [campo]: valor })

  const cambiarConcepto = (posicion, cambios) =>
    onCambiar({
      ...gasto,
      conceptos: gasto.conceptos.map((concepto, i) =>
        i === posicion ? { ...concepto, ...cambios } : concepto,
      ),
    })

  const esMexico = gasto.pais === "MX"

  const llaves = useLlaves(gasto.conceptos.length)
  const quitarConcepto = (i) => {
    llaves.quitar(i)
    cambiar("conceptos", gasto.conceptos.filter((_, j) => j !== i))
  }

  return (
    <Paper
      elevation={0}
      sx={{
        p: 2,
        borderRadius: 2,
        border: `1px dashed ${COLOR.BORDE_FUERTE}`,
        bgcolor: COLOR.LIENZO,
        mb: 1.5,
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
        <Typography variant="overline" sx={SECTION_LABEL_SX}>
          Gasto {indice + 1}
        </Typography>
        <IconButton aria-label="Eliminar" size="small" color="error" onClick={onEliminar}>
          <DeleteOutlineIcon fontSize="small" />
        </IconButton>
      </Stack>

      <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap sx={{ mb: 1.5 }}>
        <TextField
          select
          size="small"
          label="País"
          required
          sx={{ width: 150 }}
          value={gasto.pais}
          onChange={(evento) => cambiar("pais", evento.target.value)}
        >
          {PAISES.map((pais) => (
            <MenuItem key={pais.valor} value={pais.valor}>
              {pais.etiqueta}
            </MenuItem>
          ))}
        </TextField>

        <TextField
          size="small"
          type="date"
          label="Fecha de ticket"
          InputLabelProps={{ shrink: true }}
          sx={{ width: 170 }}
          value={gasto.fecha_ticket}
          onChange={(evento) => cambiar("fecha_ticket", evento.target.value)}
        />
        <TextField
          size="small"
          type="date"
          label="Fecha contable"
          InputLabelProps={{ shrink: true }}
          sx={{ width: 170 }}
          value={gasto.fecha_gasto}
          onChange={(evento) => cambiar("fecha_gasto", evento.target.value)}
        />
        <TextField
          size="small"
          label="Monto original"
          type="number"
          sx={{ width: 150 }}
          value={gasto.cantidad_original}
          onChange={(evento) => cambiar("cantidad_original", evento.target.value)}
          helperText={esMexico ? "En pesos" : "En dólares"}
        />
        {esMexico ? (
          <TextField
            size="small"
            label="Tipo de cambio"
            type="number"
            sx={{ width: 150 }}
            value={gasto.tipo_cambio}
            onChange={(evento) => cambiar("tipo_cambio", evento.target.value)}
          />
        ) : null}
      </Stack>

      <Divider sx={{ my: 1.5 }} />

      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
        <Typography variant="caption" sx={{ fontWeight: 600, color: COLOR.TEXTO_SUAVE }}>
          Conceptos · tipo mantenimiento
        </Typography>
        <Button
          size="small"
          startIcon={<AddIcon />}
          sx={{ textTransform: "none" }}
          onClick={() => cambiar("conceptos", [...gasto.conceptos, conceptoEnBlanco()])}
        >
          Concepto
        </Button>
      </Stack>

      <ListaViva>
        {gasto.conceptos.map((concepto, i) => (
          <Concepto
            key={llaves.llave(i)}
            concepto={concepto}
            categorias={categorias}
            onCambiar={(cambios) => cambiarConcepto(i, cambios)}
            onEliminar={() => quitarConcepto(i)}
          />
        ))}
      </ListaViva>

      <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 1.5 }} flexWrap="wrap" useFlexGap>
        <Button component="label" size="small" startIcon={<AttachFileIcon />} sx={{ textTransform: "none" }}>
          {gasto.factura ? gasto.factura.name.slice(0, 22) : "Factura (PDF)"}
          <input
            type="file"
            hidden
            accept="application/pdf"
            onChange={(evento) => cambiar("factura", evento.target.files[0] || null)}
          />
        </Button>
        <Button component="label" size="small" startIcon={<AttachFileIcon />} sx={{ textTransform: "none" }}>
          {gasto.ticket ? gasto.ticket.name.slice(0, 22) : "Ticket (imagen)"}
          <input
            type="file"
            hidden
            accept="image/*"
            onChange={(evento) => cambiar("ticket", evento.target.files[0] || null)}
          />
        </Button>

        <Box sx={{ flexGrow: 1 }} />

        <Typography variant="body2" fontWeight={650} color={COLOR.TINTA}>
          ${totalDeGasto(gasto).toFixed(2)}
        </Typography>
      </Stack>
    </Paper>
  )
}
