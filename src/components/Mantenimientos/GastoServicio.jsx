import {
    Box, Button, Divider, IconButton, MenuItem, Paper, Stack, TextField, Typography
} from '@/components/ui/piezas';
import { DeleteOutline as DeleteOutlineIcon, Add as AddIcon, AttachFile as AttachFileIcon } from '../ui/iconos';

import { SECTION_LABEL_SX } from '../../styles/estilosTabla';
import { ListaViva } from '@/components/ui/listaViva';
import { useLlaves } from '@/hooks/useLlaves';

const PAISES = [
    { valor: 'MX', etiqueta: 'México' },
    { valor: 'US', etiqueta: 'Estados Unidos' },
];

/**
 * Un gasto del taller dentro de un servicio.
 *
 * Lleva sus propios datos generales porque cada uno es un ticket distinto: un
 * servicio puede pagar la refacción en un lado y el consumible en otro. Lo que se
 * capture aquí se da de alta en el Administrador de Gastos tal cual, con su país,
 * sus fechas y su comprobante.
 */
const GastoServicio = ({ gasto, indice, categorias, onCambiar, onEliminar }) => {
    const cambiar = (campo, valor) => onCambiar({ ...gasto, [campo]: valor });

    const cambiarConcepto = (i, cambios) => onCambiar({
        ...gasto,
        conceptos: gasto.conceptos.map((concepto, j) => (j === i ? { ...concepto, ...cambios } : concepto)),
    });

    const llaves = useLlaves(gasto.conceptos.length);
    const quitarConcepto = (i) => {
        llaves.quitar(i);
        onCambiar({ ...gasto, conceptos: gasto.conceptos.filter((_, j) => j !== i) });
    };

    const total = gasto.conceptos.reduce(
        (suma, c) => suma + (Number(c.precio_unitario) || 0) * (Number(c.cantidad) || 0), 0);

    const esMexico = gasto.pais === 'MX';

    return (
        <Paper elevation={0} sx={{ p: 2, borderRadius: 2, border: '1px dashed var(--line-strong)', bgcolor: 'var(--surface-2)', mb: 1.5 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                <Typography variant="overline" sx={SECTION_LABEL_SX}>Gasto {indice + 1}</Typography>
                <IconButton aria-label="Eliminar" size="small" color="error" onClick={onEliminar}>
                    <DeleteOutlineIcon fontSize="small" />
                </IconButton>
            </Stack>

            <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap sx={{ mb: 1.5 }}>
                <TextField
                    select size="small" label="País" required sx={{ width: 150 }}
                    value={gasto.pais}
                    onChange={(evento) => cambiar('pais', evento.target.value)}
                >
                    {PAISES.map(p => <MenuItem key={p.valor} value={p.valor}>{p.etiqueta}</MenuItem>)}
                </TextField>

                <TextField
                    size="small" type="date" label="Fecha de ticket" InputLabelProps={{ shrink: true }}
                    sx={{ width: 170 }} value={gasto.fecha_ticket}
                    onChange={(evento) => cambiar('fecha_ticket', evento.target.value)}
                />

                <TextField
                    size="small" type="date" label="Fecha contable" InputLabelProps={{ shrink: true }}
                    sx={{ width: 170 }} value={gasto.fecha_gasto}
                    onChange={(evento) => cambiar('fecha_gasto', evento.target.value)}
                />

                <TextField
                    size="small" label="Monto original" type="number" sx={{ width: 150 }}
                    value={gasto.cantidad_original}
                    onChange={(evento) => cambiar('cantidad_original', evento.target.value)}
                    helperText={esMexico ? 'En pesos' : 'En dólares'}
                />

                {esMexico && (
                    <TextField
                        size="small" label="Tipo de cambio" type="number" sx={{ width: 150 }}
                        value={gasto.tipo_cambio}
                        onChange={(evento) => cambiar('tipo_cambio', evento.target.value)}
                    />
                )}
            </Stack>

            <Divider sx={{ my: 1.5 }} />

            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                <Typography variant="caption" sx={{ fontWeight: 600, color: 'var(--fg-muted)' }}>
                    Conceptos · tipo mantenimiento
                </Typography>
                <Button
                    size="small" startIcon={<AddIcon />} sx={{ textTransform: 'none' }}
                    onClick={() => onCambiar({
                        ...gasto,
                        conceptos: [...gasto.conceptos, { categoria: '', descripcion: '', precio_unitario: '', cantidad: 1 }],
                    })}
                >
                    Concepto
                </Button>
            </Stack>

            <ListaViva>
                {gasto.conceptos.map((concepto, i) => (
                    <Stack key={llaves.llave(i)} direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }} flexWrap="wrap" useFlexGap>
                        <TextField
                            select size="small" label="Categoría" required sx={{ width: 160 }}
                            value={concepto.categoria}
                            onChange={(evento) => cambiarConcepto(i, { categoria: evento.target.value })}
                        >
                            {categorias.map(c => <MenuItem key={c.value} value={c.value}>{c.label}</MenuItem>)}
                        </TextField>
                        <TextField
                            size="small" label="Descripción" sx={{ flex: '1 1 180px' }}
                            value={concepto.descripcion}
                            onChange={(evento) => cambiarConcepto(i, { descripcion: evento.target.value })}
                        />
                        <TextField
                            size="small" label="Precio Unit." type="number" sx={{ width: 120 }}
                            value={concepto.precio_unitario}
                            onChange={(evento) => cambiarConcepto(i, { precio_unitario: evento.target.value })}
                        />
                        <TextField
                            size="small" label="Cant." type="number" sx={{ width: 90 }}
                            value={concepto.cantidad}
                            onChange={(evento) => cambiarConcepto(i, { cantidad: evento.target.value })}
                        />
                        <IconButton aria-label="Eliminar"
                            size="small" color="error"
                            onClick={() => quitarConcepto(i)}
                        >
                            <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                    </Stack>
                ))}
            </ListaViva>

            <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 1.5 }} flexWrap="wrap" useFlexGap>
                <Button component="label" size="small" startIcon={<AttachFileIcon />} sx={{ textTransform: 'none' }}>
                    {gasto.factura ? gasto.factura.name.slice(0, 22) : 'Factura (PDF)'}
                    <input type="file" hidden accept="application/pdf" onChange={(evento) => cambiar('factura', evento.target.files[0] || null)} />
                </Button>
                <Button component="label" size="small" startIcon={<AttachFileIcon />} sx={{ textTransform: 'none' }}>
                    {gasto.ticket ? gasto.ticket.name.slice(0, 22) : 'Ticket (imagen)'}
                    <input type="file" hidden accept="image/*" onChange={(evento) => cambiar('ticket', evento.target.files[0] || null)} />
                </Button>

                <Box sx={{ flexGrow: 1 }} />

                <Typography variant="body2" fontWeight={650} color="var(--fg)">${total.toFixed(2)}</Typography>
            </Stack>
        </Paper>
    );
};

export default GastoServicio;
