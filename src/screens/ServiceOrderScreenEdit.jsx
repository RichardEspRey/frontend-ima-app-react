import { useMemo, useState, useEffect } from "react";
import {
    Autocomplete, Box, Button, Divider,
    IconButton, MenuItem, Paper, Stack, TextField, Typography
} from "@/components/ui/piezas";
import { FormularioCargando } from '@/components/ui/cargando';
import {
  DeleteOutline as DeleteOutlineIcon, Save as SaveIcon, ArrowBack as ArrowBackIcon,
} from '../components/ui/iconos';
import Swal from '@/components/ui/dialogo';
import { useNavigate, useParams } from "react-router-dom";

import GastosServicio from "../components/Mantenimientos/GastosServicio";
import useFetchCategories from "../hooks/expense_hooks/useFetchCategories";
import { TIPO_GASTO_MANTENIMIENTO, crearGasto, obtenerOrden } from "../services/mantenimiento";
import {
    CARD_SX, DARK_BTN_SX, GHOST_BTN_SX, PAGE_SHELL_SX, PAGE_TITLE_SX, SECTION_LABEL_SX,
} from "../styles/estilosTabla";
import { avisarFallo } from '../utils/avisarFallo';
import { mensajeDeError } from '../utils/errores';
import { problemaDeFechas } from '../utils/fechas';
import { detallesDeGastos, gastoIncompleto, totalDeGastos } from '../utils/ordenesServicio';
import { puedeVerRuta } from '../utils/accesoRutas';
import { esAdmin } from '../utils/bajaUsuarios';
import { useAuthStore } from '../store/useAuthStore';
import { ListaViva } from '@/components/ui/listaViva';
import { EstadoOrden, Suelto } from '@/components/ui/estado';

const apiHost = import.meta.env.VITE_API_HOST;

const RUTA_ORDENES = '/mantenimiento?pestana=ordenes';
const RUTA_GASTOS = '/admin-gastos-generales';

const money = (v) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(v || 0));

const NUMERO_SX = { fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' };

const subtotal = (d) => d.subtotal ?? d.cantidad * d.costo;

const totalConceptos = (detalles) => detalles.reduce((a, d) => a + subtotal(d), 0);

const Conceptos = ({ detalles }) => (
    <Stack divider={<Box sx={{ borderTop: '1px dashed var(--line)' }} />}>
        {detalles.map(d => (
            <Stack key={d.uid} direction="row" justifyContent="space-between" alignItems="center" spacing={1.5} sx={{ py: 1 }}>
                <Box sx={{ minWidth: 0 }}>
                    <Stack direction="row" spacing={1} alignItems="center">
                        <Typography variant="body2" fontWeight={600} color="var(--fg-2)" noWrap title={d.descripcion}>
                            {d.descripcion || '—'}
                        </Typography>
                        {d.id_gasto && <Suelto tenue className="text-xs">Gasto #{d.id_gasto}</Suelto>}
                    </Stack>
                    <Typography variant="caption" color="var(--fg-subtle)" sx={NUMERO_SX}>
                        {d.tipo_detalle}{d.categoria ? ` · ${d.categoria}` : ''} · {d.cantidad} × {money(d.costo)}
                    </Typography>
                </Box>
                <Typography variant="body2" fontWeight={600} color="var(--fg)" sx={NUMERO_SX}>{money(subtotal(d))}</Typography>
            </Stack>
        ))}
    </Stack>
);

export default function ServiceOrderScreenEdit() {
    const navigate = useNavigate();
    const { user, userPermissions } = useAuthStore();
    const veReparaciones = puedeVerRuta('/mantenimiento', { esAdmin: esAdmin(user), permisos: userPermissions });
    const rutaDeRegreso = veReparaciones ? RUTA_ORDENES : RUTA_GASTOS;
    const { orderId } = useParams();

    const { maintenanceCategories } = useFetchCategories();
    const categorias = useMemo(
        () => (maintenanceCategories || []).filter(c => String(c.id_tipo_gasto) === TIPO_GASTO_MANTENIMIENTO),
        [maintenanceCategories],
    );
    const [trucks, setTrucks] = useState([]);
    const [loadingData, setLoadingData] = useState(true);

    useEffect(() => {
        const fetchTrucks = async () => {
            const formData = new FormData();
            formData.append("op", "getTrucks");
            try {
                const res = await fetch(`${apiHost}/service_order.php`, { method: "POST", body: formData });
                const json = await res.json();
                setTrucks(json.data || []);
            } catch (e) { avisarFallo('No se pudieron cargar los camiones', e); }
        };
        fetchTrucks();
    }, []);

    const [selectedTruck, setSelectedTruck] = useState(null);
    const [ordenDeCaja, setOrdenDeCaja] = useState(null);
    const [estatusOrden, setEstatusOrden] = useState('');
    const [dateForm, setDateForm] = useState("");
    const [tipoCambioOrden, setTipoCambioOrden] = useState("");

    const [services, setServices] = useState([]);
    const [saving, setSaving] = useState(false);

    const truckOptions = useMemo(() => trucks.map(t => ({ value: String(t.value), label: String(t.label) })), [trucks]);

    useEffect(() => {
        if (!orderId) return;
        const loadOrder = async () => {
            setLoadingData(true);
            try {
                const { orden: o, servicios } = await obtenerOrden(orderId);
                setDateForm(o.fecha_orden);
                setTipoCambioOrden(o.tipo_cambio || "");
                setEstatusOrden(o.estatus || '');
                setOrdenDeCaja(o.caja_id ? `Caja ${o.nombre_caja ?? o.caja_id}` : null);
                setSelectedTruck(o.truck_id ? { value: String(o.truck_id), label: o.nombre_camion || String(o.truck_id) } : null);

                setServices(servicios.map(s => {
                    let moCost = 0;
                    const items = [];

                    s.detalles.forEach(d => {
                        if (d.tipo_detalle === 'Mano de Obra') {
                            moCost += Number(d.costo);
                        } else {
                            items.push({
                                uid: d.id_detalle,
                                id_articulo: d.id_articulo,
                                descripcion: d.descripcion,
                                tipo_detalle: d.tipo_detalle,
                                categoria: d.categoria,
                                id_gasto: d.id_gasto,
                                cantidad: Number(d.cantidad),
                                costo: Number(d.costo),
                                subtotal: Number(d.cantidad) * Number(d.costo)
                            });
                        }
                    });

                    return {
                        id_local: s.id_servicio,
                        id_servicio: s.id_servicio,
                        estatus: s.estatus,
                        tipo_mantenimiento: s.tipo_mantenimiento,
                        origen_servicio: s.origen_servicio || '',
                        tipo_reparacion: s.tipo_reparacion,
                        punto: s.punto_origen ? {
                            origen: s.punto_origen,
                            categoria: s.punto_categoria,
                            viaje: s.trip_number,
                        } : null,
                        costo_mano_obra: moCost,
                        detalles: items,
                        gastos: []
                    };
                }));
            } catch (e) {
                Swal.fire("No se pudo cargar la orden", mensajeDeError(e), "error");
            } finally { setLoadingData(false); }
        };
        loadOrder();
    }, [orderId]);

    const actualizarServicio = (idLocal, cambios) =>
        setServices(prev => prev.map(x => (x.id_local === idLocal ? { ...x, ...cambios } : x)));

    const quitarServicio = (idLocal) => setServices(prev => prev.filter(x => x.id_local !== idLocal));

    const totalGeneral = useMemo(() => services.reduce(
        (acc, s) => acc + totalConceptos(s.detalles) + totalDeGastos(s.gastos) + (s.costo_mano_obra || 0), 0), [services]);

    const guardarCambios = async () => {
        if (!dateForm) return Swal.fire("Falta la fecha", "", "warning");

        const gastosNuevos = services.flatMap(s => s.gastos);
        if (gastosNuevos.some(gastoIncompleto)) {
            return Swal.fire("Falta completar el gasto", "Cada gasto requiere país, y cada concepto requiere categoría, descripción y cantidad.", "warning");
        }
        const problema = problemaDeFechas(gastosNuevos.flatMap(gasto => [
            { etiqueta: 'fecha del ticket', fecha: gasto.fecha_ticket },
            { etiqueta: 'fecha contable', fecha: gasto.fecha_gasto },
        ]));
        if (problema) return Swal.fire(problema.titulo, problema.texto, "warning");

        setSaving(true);

        const armarServicios = (conGastos) => conGastos.map(s => {
            const detallesFinales = [...s.detalles, ...detallesDeGastos(s.gastos, categorias)];

            if (s.costo_mano_obra > 0) {
                const tieneMO = detallesFinales.some(d => d.tipo_detalle === 'Mano de Obra');
                if (!tieneMO) {
                    detallesFinales.push({
                        id_articulo: null,
                        tipo_detalle: 'Mano de Obra',
                        descripcion: 'Mano de Obra',
                        cantidad: 1,
                        costo: s.costo_mano_obra
                    });
                }
            }

            return {
                id_servicio: s.id_servicio,
                tipo_mantenimiento: s.tipo_mantenimiento,
                origen_servicio: s.origen_servicio,
                tipo_reparacion: s.tipo_reparacion,
                estatus: s.estatus || 'Pendiente',
                detalles: detallesFinales
            };
        });

        try {
            const conGastos = await Promise.all(services.map(async (s) => ({
                ...s,
                gastos: await Promise.all(s.gastos.map(async (gasto) => {
                    const creado = await crearGasto({ gasto, usuarioId: user?.id });
                    return { ...gasto, id_gasto: creado.id_gasto };
                })),
            })));

            const fd = new FormData();
            fd.append('op', 'UpdateOrder');
            fd.append('id_orden', orderId);
            fd.append('ordenData', JSON.stringify({
                fecha: dateForm,
                truck_id: selectedTruck ? selectedTruck.value : null,
                tipo_cambio: tipoCambioOrden
            }));
            fd.append('serviciosData', JSON.stringify(armarServicios(conGastos)));

            const res = await fetch(`${apiHost}/service_order.php`, { method: 'POST', body: fd });
            const json = await res.json();
            if (json.status === 'success') {
                Swal.fire(
                    "Orden actualizada",
                    gastosNuevos.length > 0 ? "El gasto también quedó en el Administrador de gastos." : "",
                    "success"
                );
                navigate(rutaDeRegreso);
            } else {
                throw new Error(json.message);
            }
        } catch (e) {
            Swal.fire('No se pudo completar la operación', mensajeDeError(e), "error");
        } finally {
            setSaving(false);
        }
    };

    if (loadingData) return <FormularioCargando />;

    const unidad = ordenDeCaja || (selectedTruck ? `Camión ${selectedTruck.label}` : 'Sin unidad');

    return (
        <Box sx={PAGE_SHELL_SX}>
            <Stack direction="row" justifyContent="space-between" alignItems="flex-end" mb={4} flexWrap="wrap" gap={2}>
                <Box>
                    <Typography variant="overline" sx={{ color: 'var(--fg-subtle)', fontWeight: 600 }}>
                        {unidad}
                    </Typography>
                    <Stack direction="row" spacing={1.5} alignItems="center" sx={PAGE_TITLE_SX}>
                        <Typography variant="h4" component="h1" fontWeight={650} color="var(--fg)">
                            Orden de servicio #{orderId}
                        </Typography>
                        {estatusOrden && <EstadoOrden estatus={estatusOrden} />}
                    </Stack>
                    <Typography variant="body2" color="var(--fg-subtle)" sx={{ mt: 0.5 }}>
                        Corrige los datos de la orden o agrega gastos a sus servicios.
                    </Typography>
                </Box>
                <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate(rutaDeRegreso)} sx={GHOST_BTN_SX}>
                    {veReparaciones ? 'Volver a órdenes' : 'Volver a gastos'}
                </Button>
            </Stack>

            <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} alignItems="flex-start">
                <Box sx={{ flex: '1 1 auto', minWidth: 0, width: '100%' }}>
                    <Paper elevation={0} sx={{ ...CARD_SX, bgcolor: 'var(--surface)', mb: 2 }}>
                        <Typography variant="overline" sx={SECTION_LABEL_SX}>Datos generales</Typography>
                        <Stack direction="row" spacing={2} sx={{ mt: 1.5 }} flexWrap="wrap" useFlexGap>
                            {ordenDeCaja ? (
                                <TextField size="small" label="Unidad" value={ordenDeCaja} disabled sx={{ width: 180 }} />
                            ) : (
                                <Autocomplete
                                    size="small"
                                    options={truckOptions}
                                    value={selectedTruck}
                                    onChange={(_evento, valor) => setSelectedTruck(valor)}
                                    isOptionEqualToValue={(a, b) => String(a.value) === String(b.value)}
                                    getOptionLabel={(opcion) => opcion?.label ?? ''}
                                    noOptionsText="Sin camiones"
                                    sx={{ width: 180 }}
                                    renderInput={(params) => <TextField {...params} label="Camión" />}
                                />
                            )}
                            <TextField
                                size="small" type="date" label="Fecha" InputLabelProps={{ shrink: true }}
                                value={dateForm} onChange={e => setDateForm(e.target.value)} sx={{ width: 180 }}
                            />
                            <TextField
                                size="small" type="number" label="Tipo de cambio (opcional)" sx={{ width: 230 }}
                                value={tipoCambioOrden} onChange={e => setTipoCambioOrden(e.target.value)}
                            />
                        </Stack>
                    </Paper>

                    {services.length === 0 && (
                        <Paper elevation={0} sx={{ ...CARD_SX, bgcolor: 'var(--surface)', mb: 2, textAlign: 'center', borderStyle: 'dashed' }}>
                            <Typography variant="body2" color="var(--fg-subtle)">La orden no tiene servicios.</Typography>
                        </Paper>
                    )}

                    <ListaViva>
                        {services.map((s, idx) => {
                            const totalItems = totalConceptos(s.detalles) + totalDeGastos(s.gastos);
                            return (
                                <Paper key={s.id_local} elevation={0} sx={{ ...CARD_SX, bgcolor: 'var(--surface)', mb: 2 }}>
                                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 1.5 }}>
                                        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                                            <Typography variant="overline" sx={SECTION_LABEL_SX}>Servicio {idx + 1}</Typography>
                                            {s.punto && (s.punto.origen === 'manual' ? (
                                                <Suelto tenue>Pendiente registrado manualmente</Suelto>
                                            ) : (
                                                <Suelto tenue>{`Inspección · ${s.punto.categoria}${s.punto.viaje ? ` · viaje ${s.punto.viaje}` : ''}`}</Suelto>
                                            ))}
                                            {s.estatus && <EstadoOrden estatus={s.estatus} />}
                                        </Stack>
                                        <IconButton aria-label="Eliminar" size="small" color="error" onClick={() => quitarServicio(s.id_local)}>
                                            <DeleteOutlineIcon fontSize="small" />
                                        </IconButton>
                                    </Stack>

                                    <TextField
                                        fullWidth size="small" label="Tipo de reparación" multiline maxRows={3}
                                        value={s.tipo_reparacion || ''}
                                        onChange={e => actualizarServicio(s.id_local, { tipo_reparacion: e.target.value.slice(0, 100) })}
                                        inputProps={{ maxLength: 100 }}
                                        sx={{ mb: 2 }}
                                    />

                                    <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
                                        <TextField
                                            select size="small" label="Mantenimiento" sx={{ minWidth: 150 }}
                                            value={s.tipo_mantenimiento || ''}
                                            onChange={e => actualizarServicio(s.id_local, { tipo_mantenimiento: e.target.value })}
                                        >
                                            <MenuItem value="Correctivo">Correctivo</MenuItem>
                                            <MenuItem value="Preventivo">Preventivo</MenuItem>
                                        </TextField>
                                        <TextField
                                            select size="small" label="Mantenimiento realizado" sx={{ minWidth: 190 }}
                                            value={s.origen_servicio || ''}
                                            onChange={e => actualizarServicio(s.id_local, { origen_servicio: e.target.value })}
                                        >
                                            <MenuItem value="Interno">Interno</MenuItem>
                                            <MenuItem value="Externo">Externo</MenuItem>
                                        </TextField>
                                        <TextField
                                            size="small" label="Costo mano de obra" type="number" sx={{ minWidth: 170 }}
                                            value={s.costo_mano_obra || ''}
                                            onChange={e => actualizarServicio(s.id_local, { costo_mano_obra: Number(e.target.value) || 0 })}
                                            InputProps={{ startAdornment: <Typography sx={{ mr: 0.5, color: 'var(--fg-subtle)' }}>$</Typography> }}
                                        />
                                    </Stack>

                                    {s.detalles.length > 0 && (
                                        <>
                                            <Divider sx={{ my: 2 }} />
                                            <Typography variant="overline" sx={SECTION_LABEL_SX}>
                                                Conceptos ({s.detalles.length})
                                            </Typography>
                                            <Conceptos detalles={s.detalles} />
                                        </>
                                    )}

                                    <Divider sx={{ my: 2 }} />
                                    <GastosServicio
                                        etiqueta="Gastos nuevos"
                                        gastos={s.gastos}
                                        categorias={categorias}
                                        onCambiar={(gastos) => actualizarServicio(s.id_local, { gastos })}
                                    />

                                    <Box sx={{ textAlign: 'right', mt: 1.5 }}>
                                        <Typography variant="caption" color="var(--fg-subtle)" sx={NUMERO_SX}>
                                            Mano de obra {money(s.costo_mano_obra)}
                                            {totalItems > 0 && ` · Conceptos ${money(totalItems)}`}
                                        </Typography>
                                        <Typography fontWeight={650} color="var(--fg)" sx={NUMERO_SX}>
                                            {money((s.costo_mano_obra || 0) + totalItems)}
                                        </Typography>
                                    </Box>
                                </Paper>
                            );
                        })}
                    </ListaViva>
                </Box>

                <Paper elevation={0} sx={{ ...CARD_SX, bgcolor: 'var(--surface)', width: { xs: '100%', md: 320 }, flexShrink: 0, position: { md: 'sticky' }, top: 16 }}>
                    <Typography variant="overline" sx={SECTION_LABEL_SX}>Detalle de orden</Typography>

                    <Stack spacing={1} sx={{ mt: 1.5, mb: 2, maxHeight: '50vh', overflowY: 'auto' }}>
                        {services.length === 0 && (
                            <Typography variant="body2" sx={{ fontStyle: 'italic', color: 'var(--fg-subtle)' }}>
                                No hay servicios en la orden.
                            </Typography>
                        )}
                        {services.map((s, idx) => (
                            <Stack key={s.id_local} direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                                <Typography variant="body2" color="var(--fg-2)" noWrap sx={{ maxWidth: 190 }} title={s.tipo_reparacion}>
                                    {idx + 1}. {s.tipo_reparacion || 'Sin descripción'}
                                </Typography>
                                <Typography variant="body2" fontWeight={600} color="var(--fg)" sx={NUMERO_SX}>
                                    {money((s.costo_mano_obra || 0) + totalConceptos(s.detalles) + totalDeGastos(s.gastos))}
                                </Typography>
                            </Stack>
                        ))}
                    </Stack>

                    <Divider />

                    <Stack direction="row" justifyContent="space-between" alignItems="baseline" sx={{ mt: 2 }}>
                        <Typography variant="body2" color="var(--fg-subtle)">Total</Typography>
                        <Typography variant="h5" fontWeight={650} color="var(--fg)" sx={NUMERO_SX}>{money(totalGeneral)}</Typography>
                    </Stack>

                    <Button
                        fullWidth variant="contained" sx={{ ...DARK_BTN_SX, mt: 3 }}
                        loading={saving} onClick={guardarCambios}
                        startIcon={<SaveIcon />}
                    >
                        Guardar cambios
                    </Button>
                    <Button fullWidth color="inherit" onClick={() => navigate(rutaDeRegreso)} disabled={saving} sx={{ mt: 1, textTransform: 'none' }}>
                        Cancelar
                    </Button>
                </Paper>
            </Stack>
        </Box>
    );
}
