import React, { useRef, useState } from 'react';
import {
  Container,
  Button,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  TextField,
  MenuItem,
  DialogActions,
  Chip,
  Grid,
} from '../../shared/ui/piezas';
import {
  EditOutlined as EditOutlinedIcon,
  DeleteOutline as DeleteOutlineIcon,
  Add as AddIcon,
  ArrowBack as ArrowBackIcon,
} from '../../shared/ui/iconos';
import { useNavigate } from 'react-router-dom';
import { DataTable, PageHeader, notify } from '../../shared/ui';
import {
    CHIP_SX, DARK_BTN_SX, GHOST_BTN_SX, CELL_STRONG_SX, ICON_BTN_SX, SECTION_TITLE_SX,
    DIALOG_PAPER_SX, DIALOG_TITLE_SX, DIALOG_CONTENT_SX, DIALOG_ACTIONS_SX,
} from '../../shared/ui/estilos';
import {
    usePersonal,
    useGuardarEmpleado,
    useEliminarEmpleado,
    validarFormularioEmpleado,
} from '../../entities/personal';
import { COLOR } from '../../shared/ui/tokens';
import { mensajeDeError } from '../../shared/api'
import { nuevaClaveEnvio } from '../../shared/lib/claveEnvio';

const CHIP_NEUTRO_SX = { ...CHIP_SX, bgcolor: COLOR.LIENZO, color: COLOR.TEXTO_SUAVE, border: `1px solid ${COLOR.BORDE}` };

const BORRAR_BTN_SX = {
    ...ICON_BTN_SX, borderRadius: 2, color: COLOR.PELIGRO, borderColor: 'var(--red-200)',
    '&:hover': { bgcolor: 'var(--red-50)', borderColor: 'var(--red-300)' },
};

const FORMULARIO_VACIO = { id: null, nombre: '', puesto: '', sueldo: '', frecuencia_pago: 'Semanal', tipo_nomina: 'MX' };

/**
 * Catálogo de personal de nómina: alta, edición y baja de empleados.
 *
 * @returns {JSX.Element} La pantalla.
 */
export default function PersonalAdmin() {
    const navigate = useNavigate();
    const { data: personal = [], isLoading, isError, error } = usePersonal();
    const guardar = useGuardarEmpleado();
    const eliminar = useEliminarEmpleado();
    const [open, setOpen] = useState(false);
    const [form, setForm] = useState(FORMULARIO_VACIO);
    const claveEnvio = useRef('');

    const handleSubmit = async () => {
        const validacion = validarFormularioEmpleado(form);
        if (!validacion.valido) return notify.aviso(validacion.mensaje);

        try {
            await guardar.mutateAsync({ ...validacion.datos, claveEnvio: claveEnvio.current });
            setOpen(false);
            notify.exito('Cambios guardados');
        } catch (e) {
            notify.error(e, 'No se pudo guardar');
        }
    };

    const handleDelete = async (id) => {
        const acepto = await notify.confirmar({
            titulo: '¿Eliminar empleado?',
            mensaje: 'El historial de pagos se conserva.',
            confirmar: 'Eliminar',
        });
        if (!acepto) return;
        try {
            await eliminar.mutateAsync(id);
        } catch (e) {
            notify.error(e, 'No se pudo eliminar');
        }
    };

    const openModal = (data = null) => {
        claveEnvio.current = nuevaClaveEnvio();
        setForm(data ?? FORMULARIO_VACIO);
        setOpen(true);
    };

    const columnas = [
        { id: 'nombre', label: 'Nombre', ordenable: true, sx: CELL_STRONG_SX },
        { id: 'puesto', label: 'Puesto', ordenable: true },
        {
            id: 'sueldo', label: 'Sueldo', ordenable: true, align: 'right',
            render: (e) => `$${e.sueldo.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
            sx: { fontWeight: 600, color: COLOR.TINTA, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' },
        },
        {
            id: 'frecuencia_pago', label: 'Frecuencia', ordenable: true,
            render: (e) => <Chip label={e.frecuencia_pago} size="small" sx={CHIP_NEUTRO_SX} />,
        },
        {
            id: 'tipo_nomina', label: 'Divisa / Nómina', ordenable: true, align: 'center',
            render: (e) => (
                <Chip
                    label={e.tipo_nomina === 'MX' ? 'Pesos (MXN)' : 'Dólares (USD)'}
                    size="small"
                    sx={e.tipo_nomina === 'MX' ? { ...CHIP_SX, bgcolor: COLOR.EXITO_FONDO, color: COLOR.EXITO, border: `1px solid ${COLOR.EXITO_BORDE}` } : { ...CHIP_SX, bgcolor: COLOR.INFO_FONDO, color: COLOR.INFO, border: `1px solid ${COLOR.INFO_BORDE}` }}
                />
            ),
        },
        {
            id: 'acciones', label: 'Acciones', align: 'center',
            render: (e) => (
                <>
                    <IconButton aria-label="Editar" onClick={() => openModal(e)} size="small" sx={{ ...ICON_BTN_SX, borderRadius: 2, mr: 1 }} title="Editar">
                        <EditOutlinedIcon sx={{ fontSize: 18 }} />
                    </IconButton>
                    <IconButton aria-label="Eliminar" onClick={() => handleDelete(e.id)} size="small" sx={BORRAR_BTN_SX} title="Eliminar">
                        <DeleteOutlineIcon sx={{ fontSize: 18 }} />
                    </IconButton>
                </>
            ),
        },
    ];

    return (
        <Container maxWidth="xl" disableGutters>
            <PageHeader
                titulo="Catálogo de personal"
                acciones={
                    <>
                        <Button
                            variant="outlined" startIcon={<ArrowBackIcon />}
                            onClick={() => navigate(-1)}
                            sx={GHOST_BTN_SX}
                        >
                            Volver a Nómina
                        </Button>
                        <Button
                            variant="contained" startIcon={<AddIcon />}
                            onClick={() => openModal()}
                            sx={DARK_BTN_SX}
                        >
                            Agregar empleado
                        </Button>
                    </>
                }
            />

            <DataTable
                filas={personal}
                porPagina={25}
                columnas={columnas}
                cargando={isLoading}
                error={isError ? mensajeDeError(error) : null}
                vacio="No hay personal registrado activo."
            />

            <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth PaperProps={{ sx: DIALOG_PAPER_SX }}>
                <DialogTitle sx={{ ...DIALOG_TITLE_SX, ...SECTION_TITLE_SX }}>
                    {form.id ? 'Editar empleado' : 'Agregar nuevo empleado'}
                </DialogTitle>
                <DialogContent sx={DIALOG_CONTENT_SX}>
                    <Grid container spacing={2} sx={{ mt: 0.5 }}>
                        <Grid size={{ xs: 12 }}>
                            <TextField label="Nombre completo" value={form.nombre} onChange={e => setForm({...form, nombre: e.target.value})} fullWidth />
                        </Grid>
                        <Grid size={{ xs: 12 }}>
                            <TextField label="Puesto (Ej. Mecánico, Velador, Limpieza)" value={form.puesto} onChange={e => setForm({...form, puesto: e.target.value})} fullWidth />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <TextField label="Sueldo a pagar" type="number" value={form.sueldo} onChange={e => setForm({...form, sueldo: e.target.value})} fullWidth />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <TextField select label="Nómina (Divisa)" value={form.tipo_nomina} onChange={e => setForm({...form, tipo_nomina: e.target.value})} fullWidth>
                                <MenuItem value="MX">Pesos (MXN)</MenuItem>
                                <MenuItem value="US">Dólares (USD)</MenuItem>
                            </TextField>
                        </Grid>
                        <Grid size={{ xs: 12 }}>
                            <TextField select label="Frecuencia de pago" value={form.frecuencia_pago} onChange={e => setForm({...form, frecuencia_pago: e.target.value})} fullWidth>
                                <MenuItem value="Semanal">Semanal</MenuItem>
                                <MenuItem value="Quincenal">Quincenal</MenuItem>
                                <MenuItem value="Mensual">Mensual</MenuItem>
                            </TextField>
                        </Grid>
                    </Grid>
                </DialogContent>
                <DialogActions sx={DIALOG_ACTIONS_SX}>
                    <Button variant="outlined" onClick={() => setOpen(false)} sx={GHOST_BTN_SX}>Cancelar</Button>
                    <Button variant="contained" onClick={handleSubmit} disabled={guardar.isPending} sx={DARK_BTN_SX}>
                        {guardar.isPending ? 'Guardando…' : 'Guardar empleado'}
                    </Button>
                </DialogActions>
            </Dialog>
        </Container>
    );
}