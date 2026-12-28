import { useMemo, useRef, useState } from 'react';
import {
    Alert, Box, Button, Checkbox, Chip, FormControlLabel, MenuItem, Paper,
    Stack, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow,
    IconButton, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography
} from '@/components/ui/piezas';
import { FilasCargando } from '@/components/ui/cargando';
import dayjs from 'dayjs';
import {
  Add as AddIcon, BuildOutlined as BuildOutlinedIcon, BlockOutlined as BlockOutlinedIcon,
  EditOutlined as EditOutlinedIcon,
} from '../ui/iconos';
import Swal from '@/components/ui/dialogo';

import BarraFiltros from './BarraFiltros';
import ConstructorOrden from './ConstructorOrden';
import ModalPendienteManual from './ModalPendienteManual';
import ModalDatosPendiente from './ModalDatosPendiente';
import { useAuthStore } from '../../store/useAuthStore';
import {
    ESTATUS_PUNTO, ETIQUETA_ESTATUS, UNIDAD, actualizarPendiente, crearPendienteManual, descartarPendientes, obtenerPendientes
} from '../../services/mantenimiento';
import {
    TABLE_CONTAINER_SX, HEADER_ROW_SX, HEADER_CELL_SX, DARK_BTN_SX,
    PAGINATION_BOX_SX, PAGINATION_SX,
} from '../../styles/estilosTabla';
import { mensajeDeError } from '../../utils/errores';
import { nuevaClaveEnvio } from '../../utils/claveEnvio';
import { contar } from '@/utils/plural';
import { palomear } from '@/components/ui/animar';
import { Estado, Suelto } from '@/components/ui/estado';
import { useListaGuardada } from '@/hooks/useListaGuardada';

const LADOS = [
    { id: UNIDAD.CAMION, etiqueta: 'Camiones', columna: 'Camión' },
    { id: UNIDAD.CAJA, etiqueta: 'Cajas', columna: 'Caja' },
];

const ORIGENES = [
    { id: '', etiqueta: 'Todos' },
    { id: 'inspeccion', etiqueta: 'Del operador' },
    { id: 'manual', etiqueta: 'Registro manual' },
];

const SIN_FILTROS = { unidad: '', texto: '', origen: '' };

const SIN_FILAS = [];

const esDescartada = (reparacion) => reparacion.estatus === ESTATUS_PUNTO.DESCARTADO;

const agruparPorUnidad = (pendientes, lado) => {
    const unidades = new Map();

    pendientes.forEach(pendiente => {
        const id = lado === UNIDAD.CAJA ? pendiente.caja_id : pendiente.truck_id;
        const clave = String(id ?? 'sin-unidad');

        if (!unidades.has(clave)) {
            unidades.set(clave, {
                clave,
                unidadId: id,
                etiqueta: (lado === UNIDAD.CAJA ? pendiente.no_caja : pendiente.no_camion) || 'Sin unidad',
                reparaciones: [],
            });
        }
        unidades.get(clave).reparaciones.push(pendiente);
    });

    return [...unidades.values()].sort((a, b) => String(a.etiqueta).localeCompare(String(b.etiqueta), 'es', { numeric: true }));
};

/**
 * Las reparaciones que esperan orden, agrupadas por unidad.
 *
 * Es el Excel que la oficina llevaba a mano: lo que el mecánico dijo que queda para
 * después, más lo que el taller levanta por su cuenta. De aquí sale la orden cuando la
 * unidad vuelve, sin tener que acordarse de nada.
 */
const PanelPendientes = () => {
    const usuario = useAuthStore(estado => estado.user);

    const [lado, setLado] = useState(UNIDAD.CAMION);
    const { datos, cargando, error: fallo, recargar: cargar, ajustar } = useListaGuardada(
        `reparaciones-pendientes-${lado}-${usuario?.id ?? ''}`, () => obtenerPendientes(lado),
    );
    const pendientes = datos ?? SIN_FILAS;
    const error = fallo && `${mensajeDeError(fallo)}${datos ? ' Lo que ves puede estar atrasado.' : ''}`;
    const [elegidos, setElegidos] = useState([]);
    const [apertura, setApertura] = useState(null);
    const [altaAbierta, setAltaAbierta] = useState(false);
    const claveEnvio = useRef('');
    const [enEdicion, setEnEdicion] = useState(null);

    const [filtros, setFiltros] = useState(SIN_FILTROS);
    const [pagina, setPagina] = useState(0);
    const [porPagina, setPorPagina] = useState(10);

    const filtrados = useMemo(() => pendientes.filter(pendiente => {
        const unidad = String((lado === UNIDAD.CAJA ? pendiente.no_caja : pendiente.no_camion) || '');
        if (filtros.unidad.trim() && unidad !== filtros.unidad.trim()) return false;

        if (filtros.origen && pendiente.origen !== filtros.origen) return false;

        const texto = `${pendiente.descripcion || ''} ${pendiente.categoria || ''} ${pendiente.operador || ''}`.toLowerCase();
        if (filtros.texto.trim() && !texto.includes(filtros.texto.trim().toLowerCase())) return false;

        return true;
    }), [pendientes, lado, filtros]);

    const todasLasUnidades = useMemo(
        () => agruparPorUnidad(filtrados, lado),
        [filtrados, lado],
    );

    const unidades = useMemo(
        () => todasLasUnidades.slice(pagina * porPagina, pagina * porPagina + porPagina),
        [todasLasUnidades, pagina, porPagina],
    );

    const hayFiltros = Object.values(filtros).some(valor => valor !== '');

    const cambiarFiltro = (campo, valor) => {
        setFiltros(prev => ({ ...prev, [campo]: valor }));
        setPagina(0);
    };

    const limpiarFiltros = () => {
        setFiltros(SIN_FILTROS);
        setPagina(0);
    };

    const alternar = (id) => setElegidos(prev =>
        prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

    const alternarUnidad = (unidad, encender) => {
        const ids = unidad.reparaciones.filter(r => !esDescartada(r)).map(r => r.id);
        setElegidos(prev => encender
            ? [...new Set([...prev, ...ids])]
            : prev.filter(id => !ids.includes(id)));
    };

    const elegidosDe = (unidad) => unidad.reparaciones.filter(r => elegidos.includes(r.id) && !esDescartada(r));

    const descartar = async (unidad) => {
        const seleccion = elegidosDe(unidad);
        const confirmacion = await Swal.fire({
            title: `¿Descartar ${contar(seleccion.length, 'reparación', 'reparaciones')}?`,
            text: 'Quedarán como descartadas y no podrán agregarse a una orden.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Descartar',
            cancelButtonText: 'Cancelar',
        });
        if (!confirmacion.isConfirmed) return;

        try {
            await descartarPendientes({ ids: seleccion.map(r => r.id), usuarioId: usuario?.id });
            const descartadas = new Set(seleccion.map(r => r.id));
            ajustar(previas => previas?.map(r => descartadas.has(r.id) ? { ...r, estatus: ESTATUS_PUNTO.DESCARTADO } : r));
            setElegidos([]);
            cargar();
        } catch (err) {
            Swal.fire('No se pudo completar la operación', mensajeDeError(err), 'error');
        }
    };

    const abrirAlta = () => {
        claveEnvio.current = nuevaClaveEnvio();
        setAltaAbierta(true);
    };

    const levantar = async (datos) => {
        try {
            await crearPendienteManual({ ...datos, usuarioId: usuario?.id, claveEnvio: claveEnvio.current });
            await palomear();
            setAltaAbierta(false);
            setLado(datos.unidadTipo);
            setElegidos([]);
            cargar();
        } catch (err) {
            Swal.fire('No se pudo completar la operación', mensajeDeError(err), 'error');
        }
    };

    const guardarDatos = async (datos) => {
        try {
            await actualizarPendiente({ ...datos, usuarioId: usuario?.id });
            await palomear();
            setEnEdicion(null);
            cargar();
        } catch (err) {
            Swal.fire('No se pudo completar la operación', mensajeDeError(err), 'error');
        }
    };

    const pestanaActual = LADOS.find(l => l.id === lado);

    return (
        <Box>
            <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2} sx={{ mb: 2 }}>
                <ToggleButtonGroup
                    exclusive size="small" value={lado}
                    onChange={(_evento, valor) => { if (valor) { setLado(valor); setElegidos([]); setPagina(0); } }}
                >
                    {LADOS.map(l => (
                        <ToggleButton
                            key={l.id} value={l.id}
                        >
                            {l.etiqueta}
                        </ToggleButton>
                    ))}
                </ToggleButtonGroup>

                <Button variant="contained" startIcon={<AddIcon />} onClick={abrirAlta} sx={DARK_BTN_SX}>
                    Levantar pendiente
                </Button>
            </Stack>

            {error && <Alert severity="error" sx={{ mb: 2 }} action={<Button onClick={cargar}>Reintentar</Button>}>{error}</Alert>}

            <BarraFiltros
                hayFiltros={hayFiltros}
                onLimpiar={limpiarFiltros}
                resumen={`${filtrados.filter(r => !esDescartada(r)).length} reparación(es) en ${todasLasUnidades.length} unidad(es)`}
            >
                <TextField
                    size="small" label={lado === UNIDAD.CAJA ? 'Caja (exacto)' : 'Camión (exacto)'}
                    sx={{ width: 150 }} value={filtros.unidad}
                    onChange={(evento) => cambiarFiltro('unidad', evento.target.value)}
                />
                <TextField
                    size="small" label="Buscar en la reparación" placeholder="aceite, llanta…"
                    sx={{ width: 260 }} value={filtros.texto}
                    onChange={(evento) => cambiarFiltro('texto', evento.target.value)}
                />
                <TextField
                    select size="small" label="Origen" sx={{ width: 190 }} value={filtros.origen}
                    onChange={(evento) => cambiarFiltro('origen', evento.target.value)}
                >
                    {ORIGENES.map(origen => (
                        <MenuItem key={origen.id || 'todos'} value={origen.id}>{origen.etiqueta}</MenuItem>
                    ))}
                </TextField>
            </BarraFiltros>

            <TableContainer component={Paper} sx={TABLE_CONTAINER_SX}>
                <Table>
                    <TableHead>
                        <TableRow sx={HEADER_ROW_SX}>
                            <TableCell sx={{ ...HEADER_CELL_SX, width: 150 }}>{pestanaActual?.columna}</TableCell>
                            <TableCell sx={HEADER_CELL_SX}>Reparaciones</TableCell>
                            <TableCell sx={{ ...HEADER_CELL_SX, width: 300 }} align="right">Acciones</TableCell>
                        </TableRow>
                    </TableHead>

                    <TableBody>
                        {cargando && (
                            <FilasCargando columnas={3} />
                        )}

                        {!cargando && unidades.length === 0 && !error && (
                            <TableRow>
                                <TableCell colSpan={3} align="center" sx={{ py: 6, color: 'var(--fg-subtle)' }}>
                                    {hayFiltros
                                        ? 'Ninguna reparación coincide con los filtros.'
                                        : `No hay reparaciones pendientes de ${lado === UNIDAD.CAJA ? 'cajas' : 'camiones'}.`}
                                </TableCell>
                            </TableRow>
                        )}

                        {!cargando && unidades.map(unidad => {
                            const seleccion = elegidosDe(unidad);
                            const vigentes = unidad.reparaciones.filter(r => !esDescartada(r)).length;
                            const todas = vigentes > 0 && seleccion.length === vigentes;

                            return (
                                <TableRow key={unidad.clave} hover>
                                    <TableCell sx={{ verticalAlign: 'top' }}>
                                        <Typography fontWeight={650} color="var(--fg)">{unidad.etiqueta}</Typography>
                                        <Typography variant="caption" color="var(--fg-subtle)">
                                            {vigentes} pendiente{vigentes === 1 ? '' : 's'}
                                        </Typography>
                                    </TableCell>

                                    <TableCell>
                                        <FormControlLabel
                                            sx={{ ml: 0, mb: 0.5 }}
                                            control={
                                                <Checkbox
                                                    size="small" checked={todas} disabled={vigentes === 0}
                                                    indeterminate={!todas && seleccion.length > 0}
                                                    onChange={() => alternarUnidad(unidad, !todas)}
                                                />
                                            }
                                            label={<Typography variant="caption" fontWeight={600} color="var(--fg-muted)">Seleccionar todo</Typography>}
                                        />

                                        {unidad.reparaciones.map((reparacion, indice) => (
                                            <Stack key={reparacion.id} direction="row" spacing={1} alignItems="flex-start" sx={{ ml: 0.5 }}>
                                                <Checkbox
                                                    size="small" sx={{ p: 0.5 }}
                                                    checked={elegidos.includes(reparacion.id)}
                                                    disabled={esDescartada(reparacion)}
                                                    onChange={() => alternar(reparacion.id)}
                                                />
                                                <Box sx={{ pt: 0.4 }}>
                                                    <Typography
                                                        variant="body2" component="span"
                                                        color={esDescartada(reparacion) ? 'var(--fg-subtle)' : 'var(--fg-2)'}
                                                        sx={esDescartada(reparacion) ? { textDecoration: 'line-through' } : undefined}
                                                    >
                                                        {indice + 1}. {reparacion.descripcion}
                                                    </Typography>
                                                    {esDescartada(reparacion) && (
                                                        <Estado forma="cancelado" tono="gris" className="ml-2 text-xs">{ETIQUETA_ESTATUS[ESTATUS_PUNTO.DESCARTADO]}</Estado>
                                                    )}
                                                    {reparacion.categoria && (
                                                        <Suelto tenue className="ml-2 text-xs">{reparacion.categoria}</Suelto>
                                                    )}
                                                    {reparacion.origen === 'manual' && (
                                                        <Suelto tenue className="ml-2 text-xs">Manual</Suelto>
                                                    )}
                                                    {(reparacion.nomenclatura || reparacion.trip_number) && (
                                                        <Typography variant="caption" color="var(--fg-subtle)" sx={{ ml: 1 }}>
                                                            viaje {reparacion.nomenclatura || reparacion.trip_number}
                                                        </Typography>
                                                    )}
                                                    <Stack direction="row" alignItems="center" spacing={0.5}>
                                                        <Typography variant="caption" color="var(--fg-subtle)">
                                                            {reparacion.operador || 'Sin operador'}
                                                            {' · enviado '}
                                                            {reparacion.fecha_reporte ? dayjs(reparacion.fecha_reporte).format('DD/MM/YY') : 'sin fecha'}
                                                        </Typography>
                                                        {!esDescartada(reparacion) && (
                                                            <Tooltip title="Editar operador y fecha de enviado">
                                                                <IconButton size="small" sx={{ p: 0.25 }} onClick={() => setEnEdicion(reparacion)}>
                                                                    <EditOutlinedIcon sx={{ fontSize: 14, color: 'var(--fg-subtle)' }} />
                                                                </IconButton>
                                                            </Tooltip>
                                                        )}
                                                    </Stack>
                                                </Box>
                                            </Stack>
                                        ))}
                                    </TableCell>

                                    <TableCell align="right" sx={{ verticalAlign: 'top' }}>
                                        <Stack direction="row" spacing={1} justifyContent="flex-end" flexWrap="wrap" useFlexGap>
                                            <Button
                                                variant="outlined" size="small" startIcon={<BuildOutlinedIcon />}
                                                disabled={seleccion.length === 0}
                                                onClick={() => setApertura({
                                                    lado,
                                                    unidadId: unidad.unidadId,
                                                    etiquetaUnidad: unidad.etiqueta,
                                                    pendientes: seleccion,
                                                })}
                                            >
                                                Realizar orden ({seleccion.length})
                                            </Button>
                                            <Button
                                                variant="outlined" size="small" color="error" startIcon={<BlockOutlinedIcon />}
                                                disabled={seleccion.length === 0}
                                                onClick={() => descartar(unidad)}
                                            >
                                                Descartar
                                            </Button>
                                        </Stack>
                                    </TableCell>
                                </TableRow>
                            );
                        })}
                    </TableBody>
                </Table>
            </TableContainer>

            <Box sx={PAGINATION_BOX_SX}>
                <TablePagination
                    component="div"
                    rowsPerPageOptions={[10, 25, 50]}
                    count={todasLasUnidades.length}
                    rowsPerPage={porPagina}
                    page={pagina}
                    onPageChange={(_evento, destino) => setPagina(destino)}
                    onRowsPerPageChange={(evento) => {
                        setPorPagina(parseInt(evento.target.value, 10));
                        setPagina(0);
                    }}
                    labelRowsPerPage="Unidades por página:"
                    labelDisplayedRows={({ from, to, count }) => `${from}-${to} de ${count}`}
                    sx={PAGINATION_SX}
                />
            </Box>

            {apertura && (
                <ConstructorOrden
                    apertura={apertura}
                    onCerrar={() => setApertura(null)}
                    onCreada={(idOrden, gastos) => {
                        const usadas = new Set(apertura.pendientes.map(r => r.id));
                        setApertura(null);
                        ajustar(previas => previas?.filter(r => !usadas.has(r.id)));
                        setElegidos([]);
                        cargar();
                        Swal.fire(
                            'Orden creada',
                            gastos > 0
                                ? `Se levantó la orden #${idOrden} y su gasto quedó en el Administrador de gastos.`
                                : `Se levantó la orden #${idOrden}.`,
                            'success',
                        );
                    }}
                />
            )}

            {enEdicion && (
                <ModalDatosPendiente
                    reparacion={enEdicion}
                    onCancelar={() => setEnEdicion(null)}
                    onGuardar={guardarDatos}
                />
            )}

            {altaAbierta && (
                <ModalPendienteManual
                    unidadTipo={lado}
                    onCancelar={() => setAltaAbierta(false)}
                    onGuardar={levantar}
                />
            )}
        </Box>
    );
};

export default PanelPendientes;
