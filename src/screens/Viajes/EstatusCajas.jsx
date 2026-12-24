import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Alert, Box, Button, Chip, IconButton, MenuItem, Paper, Select, Stack,
    Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Tooltip, Typography
} from '@/components/ui/piezas';
import { FilasCargando } from '@/components/ui/cargando';
import {
  ArrowBack as ArrowBackIcon, Refresh as RefreshIcon, UploadFile as UploadFileIcon,
  OpenInNew as OpenInNewIcon,
} from '../../components/ui/iconos';
import Swal from '@/components/ui/dialogo';

import ModalArchivo from '../../components/ModalArchivo';
import { useAuthStore } from '../../store/useAuthStore';
import {
    COLORES_ESTATUS_CAJA, LARGO_COMENTARIO, OBSERVACIONES_CAJA, UBICACIONES_CAJA, UBICACIONES_SIN_OPERADOR, guardarEstatusCaja, obtenerEstatusCajas,
    subirFianzaCaja
} from '../../services/estatusCajas';
import { HEADER_ROW_SX, HEADER_CELL_SX } from '../../styles/estilosTabla';
import { mensajeDeError } from '../../utils/errores';
import { usePaginacion } from '@/hooks/usePaginacion';
import { Paginacion } from '@/components/ui/paginacion';

const apiHost = import.meta.env.VITE_API_HOST;

const REFRESCO_MS = 5 * 60 * 1000;

const COLUMNAS = ['Cajas', 'Operador', 'Ubicación', 'Observación', 'Fianza', 'Broker', 'Comentarios'];

const CeldaComentario = ({ caja, deshabilitado, onGuardar }) => {
    const [texto, setTexto] = useState(caja.comentario ?? '');

    useEffect(() => { setTexto(caja.comentario ?? ''); }, [caja.comentario]);

    const guardarSiCambio = () => {
        const limpio = texto.trim();
        if (limpio !== (caja.comentario ?? '')) onGuardar(limpio);
    };

    return (
        <TextField
            size="small"
            multiline
            maxRows={3}
            value={texto}
            disabled={deshabilitado}
            placeholder="Sin comentarios"
            onChange={(evento) => setTexto(evento.target.value.slice(0, LARGO_COMENTARIO))}
            onBlur={guardarSiCambio}
            inputProps={{ maxLength: LARGO_COMENTARIO }}
            helperText={texto.length > LARGO_COMENTARIO - 50 ? `${texto.length}/${LARGO_COMENTARIO}` : undefined}
            sx={{ minWidth: 260, bgcolor: 'var(--surface)' }}
        />
    );
};

const MuestraColor = ({ color }) => (
    <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: color?.punto ?? 'var(--line-strong)', flexShrink: 0 }} />
);

const SelectorEstatus = ({ valor, opciones, vacio, ancho, deshabilitado, onCambiar }) => {
    const color = COLORES_ESTATUS_CAJA[valor];

    return (
        <Select
            size="small"
            value={valor || ''}
            onChange={(e) => onCambiar(e.target.value)}
            disabled={deshabilitado}
            displayEmpty
            sx={{
                minWidth: ancho,
                bgcolor: color?.fondo ?? 'white',
                color: color?.texto,
                fontWeight: color ? 700 : 400,
                '& .ImaOutlinedInput-notchedOutline': { borderColor: color ? 'transparent' : undefined },
                '& .ImaSelect-icon': { color: color?.texto },
            }}
        >
            <MenuItem value="" disabled>{vacio}</MenuItem>
            {opciones.map(opcion => (
                <MenuItem key={opcion} value={opcion}>
                    <Stack direction="row" spacing={1} alignItems="center">
                        <MuestraColor color={COLORES_ESTATUS_CAJA[opcion]} />
                        <span>{opcion}</span>
                    </Stack>
                </MenuItem>
            ))}
        </Select>
    );
};

const celdaVacia = <Typography variant="body2" color="var(--fg-subtle)">—</Typography>;

const ChipFianza = ({ fianza }) => {
    if (!fianza?.fecha_vencimiento) return <Chip size="small" label="Sin fianza" sx={{ bgcolor: 'var(--surface-3)', color: 'var(--fg-subtle)', fontWeight: 600 }} />;

    const vencida = fianza.estado === 'Vencida';
    return (
        <Tooltip title={`Vence el ${fianza.fecha_vencimiento}`}>
            <Chip
                size="small"
                label={vencida ? 'Vencida' : 'Activa'}
                sx={{
                    fontWeight: 600,
                    bgcolor: vencida ? 'var(--red-50)' : 'var(--green-50)',
                    color: vencida ? 'var(--red-700)' : 'var(--green-700)',
                }}
            />
        </Tooltip>
    );
};

const EstatusCajas = () => {
    const navigate = useNavigate();
    const { user } = useAuthStore();

    const [cajas, setCajas] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [guardando, setGuardando] = useState(null);
    const [fianzaEnModal, setFianzaEnModal] = useState(null);

    const cargar = useCallback(async (silencioso = false) => {
        if (!silencioso) setLoading(true);
        setError(null);
        try {
            setCajas(await obtenerEstatusCajas());
        } catch (err) {
            setError(mensajeDeError(err));
        } finally {
            if (!silencioso) setLoading(false);
        }
    }, []);

    useEffect(() => { cargar(); }, [cargar]);

    useEffect(() => {
        const reloj = setInterval(() => cargar(true), REFRESCO_MS);
        const alVolver = () => { if (document.visibilityState === 'visible') cargar(true); };
        window.addEventListener('focus', alVolver);
        document.addEventListener('visibilitychange', alVolver);
        return () => {
            clearInterval(reloj);
            window.removeEventListener('focus', alVolver);
            document.removeEventListener('visibilitychange', alVolver);
        };
    }, [cargar]);

    const guardarCampo = async (caja, campo, valor) => {
        const previo = cajas;
        setCajas(prev => prev.map(una => (una.caja_id === caja.caja_id ? { ...una, [campo]: valor, manual: true } : una)));
        setGuardando(caja.caja_id);

        try {
            await guardarEstatusCaja({
                cajaId: caja.caja_id,
                ubicacion: campo === 'ubicacion' ? valor : caja.ubicacion,
                observacion: campo === 'observacion' ? valor : caja.observacion,
                comentario: campo === 'comentario' ? valor : caja.comentario,
                usuarioId: user?.id,
            });
            cargar(true);
        } catch (err) {
            setCajas(previo);
            Swal.fire('No se pudo completar la operación', mensajeDeError(err), 'error');
        } finally {
            setGuardando(null);
        }
    };

    const guardarFianza = async (datos) => {
        const caja = fianzaEnModal;
        setFianzaEnModal(null);

        try {
            await subirFianzaCaja({ cajaId: caja.caja_id, archivo: datos.file, vencimiento: datos.vencimiento });
            Swal.fire({
                toast: true, position: 'bottom-end', icon: 'success',
                title: `Fianza actualizada para la caja ${caja.no_caja}`,
                showConfirmButton: false, timer: 2500
            });
            cargar();
        } catch (err) {
            Swal.fire('No se pudo completar la operación', mensajeDeError(err), 'error');
        }
    };

    const resumen = useMemo(() => {
        const contar = (observacion) => cajas.filter(una => una.observacion === observacion).length;
        return { cargadas: contar('CARGADA'), vacias: contar('VACIA') };
    }, [cajas]);

    const paginas = usePaginacion(cajas);
    return (
        <Box sx={{ p: 0 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2} sx={{ mb: 4 }}>
                <Box>
                    <Typography variant="h4" component="h1" fontWeight={650} color="var(--fg)">Estatus de cajas</Typography>
                    <Typography variant="body1" color="text.secondary">
                        Ubicación y viaje asignado de cada caja. {resumen.cargadas} cargadas · {resumen.vacias} vacías.
                    </Typography>
                </Box>

                <Stack direction="row" spacing={1.5}>
                    <Button
                        variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate('/admin-trips')}
                        sx={{ color: 'text.secondary', borderColor: 'divider', fontWeight: 600, textTransform: 'none', bgcolor: 'var(--surface)', px: 3 }}
                    >
                        Volver a viajes
                    </Button>
                    <Button
                        variant="contained" startIcon={<RefreshIcon />} onClick={() => cargar()} disabled={loading}
                        sx={{ bgcolor: 'var(--accion)', fontWeight: 600, borderRadius: 2, px: 3, textTransform: 'none', boxShadow: 'none', '&:hover': { bgcolor: 'var(--accion-hover)' } }}
                    >
                        Actualizar
                    </Button>
                </Stack>
            </Stack>

            {error && <Alert severity="error" sx={{ mb: 3 }} action={<Button onClick={() => cargar()}>Reintentar</Button>}>{error}</Alert>}

            <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid var(--line)', borderRadius: '8px' }}>
                <Table>
                    <TableHead>
                        <TableRow sx={HEADER_ROW_SX}>
                            {COLUMNAS.map(columna => (
                                <TableCell key={columna} sx={HEADER_CELL_SX}>{columna}</TableCell>
                            ))}
                        </TableRow>
                    </TableHead>

                    <TableBody>
                        {loading && (
                            <FilasCargando columnas={COLUMNAS.length} />
                        )}

                        {!loading && cajas.length === 0 && !error && (
                            <TableRow>
                                <TableCell colSpan={COLUMNAS.length} align="center" sx={{ py: 6, color: 'var(--fg-subtle)' }}>
                                    No hay cajas activas.
                                </TableCell>
                            </TableRow>
                        )}

                        {!loading && paginas.visibles.map(caja => (
                            <TableRow key={caja.caja_id} hover>
                                <TableCell>
                                    <Typography fontWeight={650} color="var(--fg)">{caja.no_caja}</Typography>
                                    {caja.trip_number && (
                                        <Typography variant="caption" color="var(--fg-subtle)">Viaje {caja.trip_number}</Typography>
                                    )}
                                </TableCell>

                                <TableCell>
                                    {caja.operador && !UBICACIONES_SIN_OPERADOR.includes(caja.ubicacion)
                                        ? <Typography variant="body2" color="var(--fg-2)">{caja.operador}</Typography>
                                        : celdaVacia}
                                </TableCell>

                                <TableCell>
                                    <SelectorEstatus
                                        valor={caja.ubicacion}
                                        opciones={UBICACIONES_CAJA}
                                        vacio="Sin ubicación"
                                        ancho={190}
                                        deshabilitado={guardando === caja.caja_id}
                                        onCambiar={(valor) => guardarCampo(caja, 'ubicacion', valor)}
                                    />
                                </TableCell>

                                <TableCell>
                                    <SelectorEstatus
                                        valor={caja.observacion}
                                        opciones={OBSERVACIONES_CAJA}
                                        vacio="Sin observación"
                                        ancho={145}
                                        deshabilitado={guardando === caja.caja_id}
                                        onCambiar={(valor) => guardarCampo(caja, 'observacion', valor)}
                                    />
                                </TableCell>

                                <TableCell>
                                    <Stack direction="row" spacing={0.5} alignItems="center">
                                        <ChipFianza fianza={caja.fianza} />
                                        {caja.fianza?.url_pdf && (
                                            <Tooltip title="Ver fianza">
                                                <IconButton size="small" component="a" href={`${apiHost}/${caja.fianza.url_pdf}`} target="_blank" rel="noreferrer">
                                                    <OpenInNewIcon fontSize="small" />
                                                </IconButton>
                                            </Tooltip>
                                        )}
                                        <Tooltip title="Subir fianza">
                                            <IconButton size="small" onClick={() => setFianzaEnModal(caja)}>
                                                <UploadFileIcon fontSize="small" />
                                            </IconButton>
                                        </Tooltip>
                                    </Stack>
                                </TableCell>

                                <TableCell>
                                    {caja.broker
                                        ? <Typography variant="body2" color="var(--fg-2)">{caja.broker}</Typography>
                                        : celdaVacia}
                                </TableCell>

                                <TableCell>
                                    <CeldaComentario
                                        caja={caja}
                                        deshabilitado={guardando === caja.caja_id}
                                        onGuardar={(texto) => guardarCampo(caja, 'comentario', texto)}
                                    />
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </TableContainer>
            <Paginacion {...paginas.props} />

            {fianzaEnModal && (
                <ModalArchivo
                    isOpen
                    onClose={() => setFianzaEnModal(null)}
                    onSave={guardarFianza}
                    title={`Fianza de la caja ${fianzaEnModal.no_caja}`}
                    saveButtonText="Subir fianza"
                />
            )}
        </Box>
    );
};

export default EstatusCajas;
