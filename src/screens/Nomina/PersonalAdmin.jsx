import React, { useRef, useState, useEffect } from 'react';
import {
    Paper, Typography, Button, Table, TableHead, TableRow, TableCell,
    TableBody, Stack, IconButton, Dialog, DialogTitle, DialogContent, TextField,
    MenuItem, DialogActions, Box, TableContainer, Chip, Grid, Tooltip,
} from '@/components/ui/piezas';
import {
  EditOutlined as EditOutlinedIcon, DeleteOutline as DeleteOutlineIcon, Add as AddIcon,
  ArrowBack as ArrowBackIcon,
} from '../../components/ui/iconos';
import { comprobarGuardado } from '../../utils/comprobarGuardado';
import Swal from '@/components/ui/dialogo';
import { useNavigate } from 'react-router-dom';
import {
    PAGE_SHELL_SX, PAGE_OVERLINE_SX, PAGE_TITLE_SX, HEADER_ROW_SX, HEADER_CELL_SX, TABLE_CONTAINER_SX,
    CELL_STRONG_SX, CELL_MUTED_SX, DARK_BTN_SX, GHOST_BTN_SX, ICON_BTN_SX,
    CHIP_NEUTRO_SX, CHIP_OK_SX, CHIP_INFO_SX,
    DIALOG_PAPER_SX, DIALOG_TITLE_SX, DIALOG_CONTENT_SX, DIALOG_ACTIONS_SX, SECTION_TITLE_SX,
} from '../../styles/estilosTabla';
import { mensajeDeError } from '../../utils/errores';
import { nuevaClaveEnvio } from '../../utils/claveEnvio';
import { CargaFallida } from '@/components/ui/cargaFallida';
import { usePaginacion } from '@/hooks/usePaginacion';
import { Paginacion } from '@/components/ui/paginacion';
import { FilasCargando } from '@/components/ui/cargando';

const apiHost = import.meta.env.VITE_API_HOST;

const NUMERO_SX = { fontVariantNumeric: 'lining-nums', whiteSpace: 'nowrap' };

const BORRAR_BTN_SX = {
    ...ICON_BTN_SX, borderRadius: 2, color: 'var(--red-700)', borderColor: 'var(--red-200)',
    '&:hover': { bgcolor: 'var(--red-50)', borderColor: 'var(--red-300)' },
};

const EDITAR_BTN_SX = { ...ICON_BTN_SX, borderRadius: 2 };

const FORM_VACIO = { id: null, nombre: '', puesto: '', sueldo: '', frecuencia_pago: 'Semanal', tipo_nomina: 'MX' };

const monto = (valor, mx) =>
    `$${Number(valor || 0).toLocaleString(mx ? 'es-MX' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function PersonalAdmin() {
    const navigate = useNavigate();
    const [personal, setPersonal] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [fallo, setFallo] = useState(false);
    const [open, setOpen] = useState(false);
    const [form, setForm] = useState(FORM_VACIO);
    const claveEnvio = useRef('');

    const fetchPersonal = async () => {
        try {
            const fd = new FormData(); fd.append('op', 'getAll');
            const res = await fetch(`${apiHost}/personal_admin.php`, { method: 'POST', body: fd });
            const json = await res.json();
            if (json.status === 'success') {
                setPersonal(json.data);
                setFallo(false);
            } else setFallo(true);
        } catch (error) {
            console.error('Error al cargar los empleados:', error);
            setFallo(true);
        } finally {
            setCargando(false);
        }
    };

    useEffect(() => { fetchPersonal(); }, []);

    const handleSubmit = async () => {
        if (!form.nombre || !form.sueldo) return Swal.fire('Nombre y sueldo son obligatorios', '', 'warning');

        const fd = new FormData();
        fd.append('op', form.id ? 'update' : 'add');
        Object.entries(form).forEach(([k, v]) => fd.append(k, v));
        if (!form.id) fd.append('clave_envio', claveEnvio.current);

        try {
            await comprobarGuardado(await fetch(`${apiHost}/personal_admin.php`, { method: 'POST', body: fd }));
            Swal.fire('Cambios guardados', '', 'success');
            setOpen(false); fetchPersonal();
        } catch (e) { Swal.fire('No se guardó', mensajeDeError(e), 'error'); }
    };

    const handleDelete = async (id) => {
        const confirm = await Swal.fire({
            title: '¿Eliminar empleado?', text: 'El historial de pagos se conserva.', icon: 'warning',
            showCancelButton: true, confirmButtonText: 'Eliminar', cancelButtonText: 'Cancelar', confirmButtonColor: '#c62828',
        });
        if (confirm.isConfirmed) {
            const fd = new FormData(); fd.append('op', 'delete'); fd.append('id', id);
            try {
                await comprobarGuardado(await fetch(`${apiHost}/personal_admin.php`, { method: 'POST', body: fd }));
                fetchPersonal();
            } catch (e) { Swal.fire('No se eliminó', mensajeDeError(e), 'error'); }
        }
    };

    const openModal = (data = null) => {
        claveEnvio.current = nuevaClaveEnvio();
        setForm(data || FORM_VACIO);
        setOpen(true);
    };

    const paginas = usePaginacion(personal);
    return (
        <Box sx={PAGE_SHELL_SX}>
            <Stack direction="row" justifyContent="space-between" alignItems="flex-end" mb={4} flexWrap="wrap" gap={2}>
                <Box>
                    <Typography variant="overline" sx={PAGE_OVERLINE_SX}>Finanzas · Nómina</Typography>
                    <Typography variant="h4" component="h1" fontWeight={650} color="var(--fg)" letterSpacing="-0.02em" sx={PAGE_TITLE_SX}>
                        Catálogo de personal
                    </Typography>
                </Box>
                <Stack direction="row" spacing={1.5}>
                    <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)} sx={GHOST_BTN_SX}>
                        Volver a Nómina
                    </Button>
                    <Button variant="contained" startIcon={<AddIcon />} onClick={() => openModal()} sx={DARK_BTN_SX}>
                        Agregar empleado
                    </Button>
                </Stack>
            </Stack>

            {fallo && <CargaFallida que="los empleados" hayDatos={personal.length > 0} cargando={cargando} onReintentar={fetchPersonal} />}

            <TableContainer fijarUltima component={Paper} elevation={0} sx={TABLE_CONTAINER_SX}>
                <Table size="small" sx={{ minWidth: 760 }}>
                    <TableHead>
                        <TableRow sx={HEADER_ROW_SX}>
                            <TableCell sx={HEADER_CELL_SX}>Nombre</TableCell>
                            <TableCell sx={HEADER_CELL_SX}>Puesto</TableCell>
                            <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'right' }}>Sueldo</TableCell>
                            <TableCell sx={HEADER_CELL_SX}>Frecuencia</TableCell>
                            <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'center' }}>Divisa</TableCell>
                            <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'center' }}>Acciones</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {paginas.visibles.map(p => {
                            const mx = p.tipo_nomina === 'MX';
                            return (
                                <TableRow key={p.id} hover>
                                    <TableCell sx={CELL_STRONG_SX}>{p.nombre}</TableCell>
                                    <TableCell sx={CELL_MUTED_SX}>{p.puesto || '—'}</TableCell>
                                    <TableCell align="right" sx={{ ...NUMERO_SX, fontWeight: 600, color: 'var(--fg)' }}>
                                        {monto(p.sueldo, mx)}
                                    </TableCell>
                                    <TableCell><Chip size="small" label={p.frecuencia_pago} sx={CHIP_NEUTRO_SX} /></TableCell>
                                    <TableCell align="center">
                                        <Chip size="small" label={mx ? 'Pesos (MXN)' : 'Dólares (USD)'} sx={mx ? CHIP_OK_SX : CHIP_INFO_SX} />
                                    </TableCell>
                                    <TableCell align="center">
                                        <Stack direction="row" spacing={1} justifyContent="center">
                                            <Tooltip title="Editar">
                                                <IconButton size="small" onClick={() => openModal(p)} sx={EDITAR_BTN_SX}>
                                                    <EditOutlinedIcon sx={{ fontSize: 18 }} />
                                                </IconButton>
                                            </Tooltip>
                                            <Tooltip title="Eliminar">
                                                <IconButton size="small" onClick={() => handleDelete(p.id)} sx={BORRAR_BTN_SX}>
                                                    <DeleteOutlineIcon sx={{ fontSize: 18 }} />
                                                </IconButton>
                                            </Tooltip>
                                        </Stack>
                                    </TableCell>
                                </TableRow>
                            );
                        })}
                        {personal.length === 0 && (cargando ? <FilasCargando columnas={6} /> : (
                            <TableRow>
                                <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                                    <Typography variant="body2" color="var(--fg-subtle)">{fallo ? 'Sin datos por mostrar.' : 'No hay personal registrado activo.'}</Typography>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </TableContainer>
            <Paginacion {...paginas.props} />

            <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth PaperProps={{ sx: DIALOG_PAPER_SX }}>
                <DialogTitle sx={DIALOG_TITLE_SX}>
                    <Typography variant="h6" sx={SECTION_TITLE_SX}>
                        {form.id ? 'Editar empleado' : 'Agregar nuevo empleado'}
                    </Typography>
                </DialogTitle>
                <DialogContent sx={DIALOG_CONTENT_SX}>
                    <Grid container spacing={2} sx={{ mt: 0.5 }}>
                        <Grid size={12}>
                            <TextField label="Nombre completo" value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} fullWidth sx={{ bgcolor: 'var(--surface)' }} />
                        </Grid>
                        <Grid size={12}>
                            <TextField label="Puesto (Ej. Mecánico, Velador, Limpieza)" value={form.puesto} onChange={e => setForm({ ...form, puesto: e.target.value })} fullWidth sx={{ bgcolor: 'var(--surface)' }} />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <TextField label="Sueldo a pagar" type="number" value={form.sueldo} onChange={e => setForm({ ...form, sueldo: e.target.value })} fullWidth sx={{ bgcolor: 'var(--surface)' }} />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <TextField select label="Nómina (Divisa)" value={form.tipo_nomina} onChange={e => setForm({ ...form, tipo_nomina: e.target.value })} fullWidth sx={{ bgcolor: 'var(--surface)' }}>
                                <MenuItem value="MX">Pesos (MXN)</MenuItem>
                                <MenuItem value="US">Dólares (USD)</MenuItem>
                            </TextField>
                        </Grid>
                        <Grid size={12}>
                            <TextField select label="Frecuencia de pago" value={form.frecuencia_pago} onChange={e => setForm({ ...form, frecuencia_pago: e.target.value })} fullWidth sx={{ bgcolor: 'var(--surface)' }}>
                                <MenuItem value="Semanal">Semanal</MenuItem>
                                <MenuItem value="Quincenal">Quincenal</MenuItem>
                                <MenuItem value="Mensual">Mensual</MenuItem>
                            </TextField>
                        </Grid>
                    </Grid>
                </DialogContent>
                <DialogActions sx={DIALOG_ACTIONS_SX}>
                    <Button variant="outlined" onClick={() => setOpen(false)} sx={GHOST_BTN_SX}>Cancelar</Button>
                    <Button variant="contained" onClick={handleSubmit} sx={DARK_BTN_SX}>Guardar empleado</Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}
