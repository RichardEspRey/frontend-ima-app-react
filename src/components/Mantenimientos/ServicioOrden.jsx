import {
    Box, Button, Chip, Divider, IconButton, MenuItem, Paper, Stack, TextField, Typography
} from '@/components/ui/piezas';
import { DeleteOutline as DeleteOutlineIcon, Add as AddIcon } from '../ui/iconos';

import GastoServicio from './GastoServicio';
import { hoy } from '../../services/mantenimiento';
import { nuevaClaveEnvio } from '../../utils/claveEnvio';
import { CARD_SX, SECTION_LABEL_SX } from '../../styles/estilosTabla';
import { ListaViva } from '@/components/ui/listaViva';
import { useLlaves } from '@/hooks/useLlaves';

const gastoEnBlanco = () => ({
    clave: nuevaClaveEnvio(),
    pais: '',
    fecha_ticket: hoy(),
    fecha_gasto: hoy(),
    cantidad_original: '',
    tipo_cambio: '',
    factura: null,
    ticket: null,
    conceptos: [{ categoria: '', descripcion: '', precio_unitario: '', cantidad: 1 }],
});

/**
 * Un servicio de la orden: una reparación, su mano de obra y los conceptos de gasto
 * que lleve. El tipo de reparación nace del punto que reportó el operador y se puede
 * corregir aquí mismo, que es lo que pidió operaciones.
 */
const ServicioOrden = ({ servicio, indice, categorias, onCambiar, onEliminar }) => {
    const llaves = useLlaves(servicio.gastos.length);
    const quitarGasto = (i) => {
        llaves.quitar(i);
        onCambiar({ ...servicio, gastos: servicio.gastos.filter((_, j) => j !== i) });
    };

    const cambiar = (campo, valor) => onCambiar({ ...servicio, [campo]: valor });

    const totalGastos = servicio.gastos.reduce((suma, gasto) => suma + gasto.conceptos.reduce(
        (sub, c) => sub + (Number(c.precio_unitario) || 0) * (Number(c.cantidad) || 0), 0), 0);
    const total = (Number(servicio.costo_mano_obra) || 0) + totalGastos;

    return (
        <Paper elevation={0} sx={{ ...CARD_SX, bgcolor: 'var(--surface)', mb: 2 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 1.5 }}>
                <Stack direction="row" spacing={1} alignItems="center">
                    <Typography variant="overline" sx={SECTION_LABEL_SX}>Servicio {indice + 1}</Typography>
                    {servicio.origen === 'inspeccion' && (
                        <Chip size="small" label={servicio.categoria || 'Inspección'} sx={{ height: 20, fontSize: '0.72rem', bgcolor: 'var(--blue-50)', color: 'var(--blue-700)' }} />
                    )}
                    {servicio.origen === 'pendiente' && (
                        <Chip size="small" label="Pendiente previo" sx={{ height: 20, fontSize: '0.72rem', bgcolor: 'var(--orange-50)', color: 'var(--orange-700)' }} />
                    )}
                </Stack>

                <IconButton aria-label="Eliminar" size="small" color="error" onClick={onEliminar}>
                    <DeleteOutlineIcon fontSize="small" />
                </IconButton>
            </Stack>

            <TextField
                fullWidth
                size="small"
                label="Tipo de reparación"
                value={servicio.tipo_reparacion}
                onChange={(evento) => cambiar('tipo_reparacion', evento.target.value.slice(0, 100))}
                inputProps={{ maxLength: 100 }}
                sx={{ mb: 2 }}
            />

            <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
                <TextField
                    select size="small" label="Mantenimiento" sx={{ minWidth: 150 }}
                    value={servicio.tipo_mantenimiento}
                    onChange={(evento) => cambiar('tipo_mantenimiento', evento.target.value)}
                >
                    <MenuItem value="Correctivo">Correctivo</MenuItem>
                    <MenuItem value="Preventivo">Preventivo</MenuItem>
                </TextField>

                <TextField
                    select size="small" label="Origen" sx={{ minWidth: 130 }}
                    value={servicio.origen_servicio}
                    onChange={(evento) => cambiar('origen_servicio', evento.target.value)}
                >
                    <MenuItem value="Interno">Interno</MenuItem>
                    <MenuItem value="Externo">Externo</MenuItem>
                </TextField>

                <TextField
                    size="small" label="Costo mano de obra" type="number" sx={{ minWidth: 170 }}
                    value={servicio.costo_mano_obra}
                    onChange={(evento) => cambiar('costo_mano_obra', evento.target.value)}
                    InputProps={{ startAdornment: <Typography sx={{ mr: 0.5, color: 'var(--fg-subtle)' }}>$</Typography> }}
                />
            </Stack>

            <Divider sx={{ my: 2 }} />

            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                <Typography variant="overline" sx={SECTION_LABEL_SX}>
                    Gastos {servicio.gastos.length > 0 && `(${servicio.gastos.length})`}
                </Typography>
                <Button
                    size="small"
                    startIcon={<AddIcon />}
                    onClick={() => onCambiar({ ...servicio, gastos: [...servicio.gastos, gastoEnBlanco()] })}
                    sx={{ textTransform: 'none' }}
                >
                    Agregar gasto
                </Button>
            </Stack>

            {servicio.gastos.length === 0 && (
                <Typography variant="body2" sx={{ fontStyle: 'italic', color: 'var(--fg-subtle)', mb: 1 }}>
                    Sin refacciones, herramienta ni consumibles. Los conceptos agregados se registran como gasto y no se descuentan del inventario.
                </Typography>
            )}

            <ListaViva>
                {servicio.gastos.map((gasto, i) => (
                    <GastoServicio
                        key={llaves.llave(i)}
                        gasto={gasto}
                        indice={i}
                        categorias={categorias}
                        onCambiar={(actualizado) => onCambiar({
                            ...servicio,
                            gastos: servicio.gastos.map((g, j) => (j === i ? actualizado : g)),
                        })}
                        onEliminar={() => quitarGasto(i)}
                    />
                ))}
            </ListaViva>

            <Box sx={{ textAlign: 'right', mt: 1.5 }}>
                <Typography variant="caption" color="var(--fg-subtle)">
                    Mano de obra ${(Number(servicio.costo_mano_obra) || 0).toFixed(2)}
                    {totalGastos > 0 && ` · Gastos $${totalGastos.toFixed(2)}`}
                </Typography>
                <Typography fontWeight={650} color="var(--fg)">${total.toFixed(2)}</Typography>
            </Box>
        </Paper>
    );
};

export default ServicioOrden;
