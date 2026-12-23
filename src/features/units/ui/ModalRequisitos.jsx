import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  Grid,
  IconButton,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography,
} from "../../../shared/ui/piezas"
import { Close as CloseIcon } from "../../../shared/ui/iconos"
import { COLOR } from "../../../shared/ui/tokens"

const CATEGORIAS_SUGERIDAS = ["USA", "MEX", "Otros"]

/**
 * Configura qué documentos se le exigen a un tipo de unidad.
 *
 * Lo que se crea aquí se convierte en una columna de la tabla y en un campo del
 * expediente, sin tocar código.
 *
 * @param {object} props Propiedades del componente.
 * @param {boolean} props.abierto Si el modal se muestra.
 * @param {Function} props.onCerrar Cierra el modal.
 * @param {object} props.descriptor El descriptor del tipo de unidad.
 * @param {Array} props.requisitos Los requisitos ya configurados.
 * @param {object} props.nuevo El requisito que se está creando.
 * @param {Function} props.onNuevoChange Recibe el requisito con el cambio aplicado.
 * @param {Function} props.onCrear Da de alta el requisito nuevo.
 * @param {Function} props.onEliminar Recibe el requisito a quitar.
 * @param {boolean} [props.guardando] Si hay una operación en curso.
 * @returns {object} El modal renderizado.
 */
export function ModalRequisitos({
  abierto,
  onCerrar,
  descriptor,
  requisitos = [],
  nuevo,
  onNuevoChange,
  onCrear,
  onEliminar,
  guardando,
}) {
  const categorias = [
    ...new Set([...CATEGORIAS_SUGERIDAS, ...requisitos.map((r) => r.categoria)]),
  ].filter(Boolean)

  return (
    <Dialog open={abierto} onClose={onCerrar} maxWidth="sm" fullWidth>
      <DialogTitle
        sx={{ fontWeight: 650, display: "flex", justifyContent: "space-between", alignItems: "center" }}
      >
        Configurar requisitos de {descriptor.etiquetas.singular}
        <IconButton aria-label="Cerrar" onClick={onCerrar} size="small" sx={{ color: "text.secondary" }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent>
        <Stack spacing={3} sx={{ mt: 1 }}>
          <Box sx={{ bgcolor: COLOR.LIENZO, p: 2, borderRadius: 2, border: `1px solid ${COLOR.BORDE}` }}>
            <Typography variant="subtitle2" fontWeight={600} mb={1}>
              Requisitos activos:
            </Typography>
            <Stack direction="row" flexWrap="wrap" gap={1}>
              {requisitos.map((requisito) => (
                <Chip
                  key={requisito.key_name}
                  label={requisito.label}
                  onDelete={() => onEliminar(requisito)}
                  size="small"
                  color="primary"
                  variant="outlined"
                />
              ))}
            </Stack>
          </Box>

          <Divider />

          <Typography variant="subtitle2" fontWeight={600}>
            Crear nuevo requisito
          </Typography>

          <TextField
            label="Nombre del requisito"
            fullWidth
            size="small"
            value={nuevo.label}
            onChange={(e) => onNuevoChange({ ...nuevo, label: e.target.value })}
            placeholder="Ej. Tarjeta de Circulación"
          />

          <Grid container spacing={2}>
            <Grid size={{ xs: 6 }}>
              <TextField
                select
                label="Categoría (Región)"
                size="small"
                fullWidth
                value={nuevo.categoria}
                onChange={(e) => onNuevoChange({ ...nuevo, categoria: e.target.value })}
              >
                {categorias.map((categoria) => (
                  <MenuItem key={categoria} value={categoria}>
                    {categoria}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 6 }}>
              <TextField
                select
                label="Tipo de dato"
                size="small"
                fullWidth
                value={nuevo.tipo}
                onChange={(e) => onNuevoChange({ ...nuevo, tipo: e.target.value })}
              >
                <MenuItem value="file">Subir archivo</MenuItem>
                <MenuItem value="text">Texto libre</MenuItem>
              </TextField>
            </Grid>
          </Grid>

          {nuevo.tipo === "file" && (
            <FormControlLabel
              control={
                <Switch
                  checked={nuevo.tiene_vencimiento}
                  onChange={(e) => onNuevoChange({ ...nuevo, tiene_vencimiento: e.target.checked })}
                />
              }
              label="Requiere vencimiento"
            />
          )}

          <Button variant="contained" onClick={onCrear} disableElevation disabled={guardando}>
            Agregar al expediente
          </Button>
        </Stack>
      </DialogContent>
    </Dialog>
  )
}
