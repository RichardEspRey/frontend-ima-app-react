import React, { useState, useEffect } from 'react';
import {
    Paper, Typography, Button, Table, TableHead, TableRow,
    TableCell, TableBody, Stack, Chip, Box, TableContainer, CircularProgress,
} from '@/components/ui/piezas';
import { useNavigate } from 'react-router-dom';
import { comprobarGuardado } from '../../utils/comprobarGuardado';
import Swal from '@/components/ui/dialogo';
import {
  ManageAccounts as ManageAccountsIcon, LockOpen as LockOpenIcon, LockOutlined as LockOutlinedIcon,
  VisibilityOutlined as VisibilityOutlinedIcon,
} from '../../components/ui/iconos';
import {
    PAGE_SHELL_SX, PAGE_OVERLINE_SX, PAGE_TITLE_SX, HEADER_ROW_SX, HEADER_CELL_SX, TABLE_CONTAINER_SX,
    CELL_STRONG_SX, CELL_MUTED_SX, DARK_BTN_SX, GHOST_BTN_SX, CHIP_NEUTRO_SX, CHIP_OK_SX, CHIP_INFO_SX,
} from '../../styles/estilosTabla';
import { mensajeDeError } from '../../utils/errores';
import { CargaFallida } from '@/components/ui/cargaFallida';
import { usePaginacion } from '@/hooks/usePaginacion';
import { Paginacion } from '@/components/ui/paginacion';

const apiHost = import.meta.env.VITE_API_HOST;

const NUMERO_SX = { fontVariantNumeric: 'lining-nums', whiteSpace: 'nowrap' };

const BOTON_FILA_SX = { ...GHOST_BTN_SX, px: 1.5, py: 0.4, fontSize: '0.78rem' };

const AUTORIZAR_BTN_SX = {
    textTransform: 'none', fontWeight: 600, borderRadius: 2, px: 1.5, py: 0.4, fontSize: '0.78rem', boxShadow: 'none',
    bgcolor: '#f59e0b', color: '#fff', '&:hover': { bgcolor: '#d97706', boxShadow: 'none' },
};

const pesos = (v) => `$${Number(v || 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const dolares = (v) => `$${Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function PagosAdministrativos() {
    const [weeks, setWeeks] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [fallo, setFallo] = useState(false);
    const navigate = useNavigate();

    const fetchWeeks = async () => {
        try {
            const fd = new FormData(); fd.append('op', 'get_weeks');
            const res = await fetch(`${apiHost}/pagos_admin.php`, { method: 'POST', body: fd });
            const json = await res.json();
            if (json.status === 'success') {
                setWeeks(json.data);
                setFallo(false);
            } else setFallo(true);
        } catch (error) {
            console.error('Error al cargar las semanas:', error);
            setFallo(true);
        } finally {
            setCargando(false);
        }
    };

    useEffect(() => { fetchWeeks(); }, []);

    const handleAuthorize = async (week) => {
        const confirm = await Swal.fire({
            title: `¿Autorizar semana ${week.semana}?`,
            text: 'El corte se cerrará y no podrán agregarse pagos a esta semana.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Autorizar',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: 'var(--accion)',
        });

        if (confirm.isConfirmed) {
            const fd = new FormData();
            fd.append('op', 'authorize');
            fd.append('period_id', week.period_id);
            fd.append('anio', week.anio);
            fd.append('semana', week.semana);
            fd.append('fecha_corte', week.fecha_corte);

            try {
                await comprobarGuardado(await fetch(`${apiHost}/pagos_admin.php`, { method: 'POST', body: fd }));
                Swal.fire('Autorizado', 'Semana cerrada', 'success');
                fetchWeeks();
            } catch (e) {
                Swal.fire('No se autorizó la semana', mensajeDeError(e), 'error');
            }
        }
    };

    const paginas = usePaginacion(weeks);
    return (
        <Box sx={PAGE_SHELL_SX}>
            <Stack direction="row" justifyContent="space-between" alignItems="flex-end" mb={4} flexWrap="wrap" gap={2}>
                <Box>
                    <Typography variant="overline" sx={PAGE_OVERLINE_SX}>Finanzas · Nómina</Typography>
                    <Typography variant="h4" component="h1" fontWeight={650} color="var(--fg)" letterSpacing="-0.02em" sx={PAGE_TITLE_SX}>
                        Nómina
                    </Typography>
                </Box>
                <Button variant="contained" startIcon={<ManageAccountsIcon />} onClick={() => navigate('/personal')} sx={DARK_BTN_SX}>
                    Administrar personal
                </Button>
            </Stack>

            {fallo && <CargaFallida que="las semanas" hayDatos={weeks.length > 0} cargando={cargando} onReintentar={fetchWeeks} />}

            <TableContainer fijarUltima component={Paper} elevation={0} sx={TABLE_CONTAINER_SX}>
                <Table size="small" sx={{ minWidth: 900 }}>
                    <TableHead>
                        <TableRow sx={HEADER_ROW_SX}>
                            <TableCell sx={HEADER_CELL_SX}>Semana</TableCell>
                            <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'center' }}>Personal MX</TableCell>
                            <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'right' }}>Nómina MXN</TableCell>
                            <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'center' }}>Personal US</TableCell>
                            <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'right' }}>Nómina USD</TableCell>
                            <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'center' }}>Estado</TableCell>
                            <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'center' }}>Detalle</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {paginas.visibles.map(w => {
                            const pendiente = w.estado === 'Pendiente';
                            return (
                                <TableRow key={w.period_id} hover>
                                    <TableCell>
                                        <Typography variant="body2" sx={CELL_STRONG_SX}>Semana {w.semana} · {w.anio}</Typography>
                                        <Typography variant="caption" sx={{ ...CELL_MUTED_SX, ...NUMERO_SX }}>
                                            Corte {String(w.fecha_corte || '').split(' ')[0]}
                                        </Typography>
                                    </TableCell>
                                    <TableCell align="center">
                                        <Chip size="small" label={`${w.emps_mx} personas`} sx={CHIP_OK_SX} />
                                    </TableCell>
                                    <TableCell align="right" sx={{ ...NUMERO_SX, fontWeight: 600, color: 'var(--fg)' }}>
                                        {pesos(w.total_mx)} <Typography component="span" variant="caption" color="var(--fg-subtle)">MXN</Typography>
                                    </TableCell>
                                    <TableCell align="center">
                                        <Chip size="small" label={`${w.emps_us} personas`} sx={CHIP_INFO_SX} />
                                    </TableCell>
                                    <TableCell align="right" sx={{ ...NUMERO_SX, fontWeight: 600, color: 'var(--fg)' }}>
                                        {dolares(w.total_us)} <Typography component="span" variant="caption" color="var(--fg-subtle)">USD</Typography>
                                    </TableCell>
                                    <TableCell align="center">
                                        {pendiente ? (
                                            <Button size="small" variant="contained" startIcon={<LockOpenIcon sx={{ fontSize: 16 }} />} onClick={() => handleAuthorize(w)} sx={AUTORIZAR_BTN_SX}>
                                                Autorizar pago
                                            </Button>
                                        ) : (
                                            <Chip size="small" icon={<LockOutlinedIcon sx={{ fontSize: 14 }} />} label="Cerrado" sx={CHIP_NEUTRO_SX} />
                                        )}
                                    </TableCell>
                                    <TableCell align="center">
                                        <Button
                                            size="small"
                                            variant="outlined"
                                            startIcon={<VisibilityOutlinedIcon sx={{ fontSize: 16 }} />}
                                            onClick={() => navigate(`/detalle-pago/${w.period_id}`, { state: w })}
                                            sx={BOTON_FILA_SX}
                                        >
                                            Resumen
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            );
                        })}
                        {weeks.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                                    {cargando
                                        ? <CircularProgress size={24} />
                                        : <Typography variant="body2" color="var(--fg-subtle)">{fallo ? 'Sin datos por mostrar.' : 'No hay semanas registradas.'}</Typography>}
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </TableContainer>
            <Paginacion {...paginas.props} />
        </Box>
    );
}
