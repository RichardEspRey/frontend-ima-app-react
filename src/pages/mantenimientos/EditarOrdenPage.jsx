import { useMemo, useRef, useState, useEffect } from "react";
import {
  Box,
  Button,
  Collapse,
  Container,
  Divider,
  FormControlLabel,
  MenuItem,
  Paper,
  Stack,
  Switch,
  TextField,
  Typography,
} from "../../shared/ui/piezas";
import { Save as SaveIcon, Add as AddIcon, ArrowBack as ArrowBackIcon } from "../../shared/ui/iconos";
import { useNavigate, useParams } from "react-router-dom";

import { useFetchInventoryItems } from "../../entities/expense";
import {
  useFetchRepairTypes,
  etiquetaUnidad,
  origenDeServicio,
  separarManoDeObra,
  totalDeConceptos,
  useActualizarOrden,
  useCamionesDeOrden,
  useOrden,
} from "../../entities/service-order";
import { PERMISOS, usePermisos } from "../../shared/auth";
import { moneda } from "../../shared/lib/formato";
import { PantallaEsqueleto,
    CARD_SX, COLOR, DARK_BTN_SX, EstadoError, GHOST_BTN_SX, PAGE_SHELL_SX,
    PAGE_TITLE_SX, SECTION_LABEL_SX, SelectorBusqueda, notify,
} from "../../shared/ui";
import { ChipEstatusOrden, ConceptosDeServicio, ServiciosDeOrden } from "../../features/service-order";
import { ListaViva } from "../../shared/ui/ListaViva";

const RUTA_ORDENES = "/mantenimiento?pestana=ordenes";
const RUTA_GASTOS = "/admin-gastos-generales";

const NUMERO_SX = { fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' };

/**
 * Edición de una orden de servicio existente.
 *
 * La orden llega completa de `mtto.php`: cada servicio con la reparación de la
 * que salió y cada concepto con su categoría y su gasto. Los servicios que ya
 * tiene se editan ahí mismo; al guardar o cancelar se vuelve a la pestaña de
 * órdenes de Reparaciones. Se ve igual que el armado de una orden nueva: una
 * tarjeta por servicio y el resumen con el total fijo a la derecha.
 *
 * @returns {object} La pantalla.
 */
export default function EditarOrdenPage() {
    const navigate = useNavigate();
    const { can } = usePermisos();
    const veReparaciones = can(PERMISOS.MANT_INSPECCION_FINAL);
    const rutaDeRegreso = veReparaciones ? RUTA_ORDENES : RUTA_GASTOS;
    const textoDeRegreso = veReparaciones ? "Volver a órdenes" : "Volver a gastos";
    const { orderId } = useParams();

    const { inventoryItems, loading: itemsLoading } = useFetchInventoryItems();
    const { repairTypes } = useFetchRepairTypes();
    const { data: trucks = [] } = useCamionesDeOrden();
    const consultaOrden = useOrden(orderId);
    const actualizar = useActualizarOrden();
    const [cargada, setCargada] = useState(false);

    const [selectedTruck, setSelectedTruck] = useState(null);
    const [ordenDeCaja, setOrdenDeCaja] = useState(null);
    const [estatusOrden, setEstatusOrden] = useState('');
    const [dateForm, setDateForm] = useState("");
    const [tipoCambioOrden, setTipoCambioOrden] = useState("");

    const [nuevoAbierto, setNuevoAbierto] = useState(false);
    const [tipoMantenimiento, setTipoMantenimiento] = useState("Correctivo");
    const [origenServicio, setOrigenServicio] = useState("Interno");
    const [tipoReparacion, setTipoReparacion] = useState(null);
    const [costoMO, setCostoMO] = useState("");
    const [usarItems, setUsarItems] = useState(false);

    const [itemSeleccionado, setItemSeleccionado] = useState(null);
    const [cant, setCant] = useState(1);
    const [pendItems, setPendItems] = useState([]);

    const [services, setServices] = useState([]);
    const [saving, setSaving] = useState(false);
    const seq = useRef(1);

    const truckOptions = useMemo(() => trucks.map(t => ({ value: t.value, label: t.label })), [trucks]);
    const invOptions = useMemo(() => inventoryItems.map(it => ({
        value: it.value,
        label: it.label,
        costo_unidad: parseFloat(it.costo_unidad || 0),
        cantidad_stock: parseInt(it.cantidad_stock || 0, 10),
    })), [inventoryItems]);

    useEffect(() => {
        if (!consultaOrden.data || cargada) return;
        const { orden: o, servicios } = consultaOrden.data;

        setDateForm(o.fecha_orden);
        setTipoCambioOrden(o.tipo_cambio || "");
        setEstatusOrden(o.estatus || '');
        setOrdenDeCaja(o.caja_id ? etiquetaUnidad({ nombre_caja: o.nombre_caja || o.caja_id }) : null);
        setSelectedTruck(o.truck_id ? { value: o.truck_id, label: o.nombre_camion || o.truck_id } : null);
        setServices(servicios.map(s => {
            const { manoDeObra, conceptos } = separarManoDeObra(s.detalles);
            return {
                id_local: seq.current++,
                id_servicio: s.id_servicio,
                estatus: s.estatus,
                tipo_mantenimiento: s.tipo_mantenimiento,
                origen_servicio: s.origen_servicio,
                tipo_reparacion: s.tipo_reparacion,
                origen: origenDeServicio(s),
                costo_mano_obra: manoDeObra,
                detalles: conceptos.map(d => ({
                    uid: d.id_detalle,
                    id_articulo: d.id_articulo,
                    descripcion: d.descripcion,
                    tipo_detalle: d.tipo_detalle,
                    categoria: d.categoria,
                    id_gasto: d.id_gasto,
                    cantidad: d.cantidad,
                    costo: d.costo,
                    subtotal: d.cantidad * d.costo,
                })),
            };
        }));
        setCargada(true);
    }, [consultaOrden.data, cargada]);

    const addItemToPending = (tipo) => {
        if (!itemSeleccionado || !cant) return;
        setPendItems(prev => [...prev, {
            uid: Date.now() + Math.random(),
            id_articulo: itemSeleccionado.value,
            descripcion: itemSeleccionado.label,
            tipo_detalle: tipo === 'consumible' ? 'Consumible' : 'Refaccion',
            cantidad: Number(cant),
            costo: itemSeleccionado.costo_unidad,
            subtotal: Number(cant) * itemSeleccionado.costo_unidad
        }]);
        setItemSeleccionado(null);
        setCant(1);
    };

    const limpiarNuevo = () => {
        setTipoReparacion(null);
        setCostoMO("");
        setPendItems([]);
        setUsarItems(false);
        setItemSeleccionado(null);
        setCant(1);
    };

    const agregarServicio = () => {
        if (!tipoReparacion) return notify.aviso("", "Falta la reparación");
        setServices(prev => [...prev, {
            id_local: seq.current++,
            id_servicio: null,
            tipo_mantenimiento: tipoMantenimiento,
            origen_servicio: origenServicio,
            tipo_reparacion: tipoReparacion.label,
            estatus: 'Pendiente',
            costo_mano_obra: Number(costoMO || 0),
            detalles: usarItems ? [...pendItems] : []
        }]);
        limpiarNuevo();
        setNuevoAbierto(false);
    };

    const actualizarServicio = (idLocal, cambios) =>
        setServices(prev => prev.map(x => (x.id_local === idLocal ? { ...x, ...cambios } : x)));

    const quitarServicio = (idLocal) => setServices(prev => prev.filter(x => x.id_local !== idLocal));

    const handleCreateRepair = (val) => setTipoReparacion({label: val, value: val});

    const totalGeneral = useMemo(() => services.reduce(
        (acc, s) => acc + totalDeConceptos(s.detalles) + (s.costo_mano_obra || 0), 0), [services]);

    const guardarCambios = async () => {
        if (!dateForm) return notify.aviso("", "Falta la fecha");

        setSaving(true);

        const serviciosPayload = services.map(s => {
            const detallesFinales = [...s.detalles];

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
            await actualizar.mutateAsync({
                ordenId: orderId,
                orden: {
                    fecha: dateForm,
                    truck_id: selectedTruck ? selectedTruck.value : null,
                    tipo_cambio: tipoCambioOrden,
                },
                servicios: serviciosPayload,
            });
            notify.exito("Orden actualizada", "Actualizado");
            navigate(rutaDeRegreso);
        } catch (e) {
            notify.error(e);
        } finally {
            setSaving(false);
        }
    };

    if (consultaOrden.isError) {
        return (
            <Container maxWidth="md" disableGutters>
                <EstadoError error={consultaOrden.error} onReintentar={consultaOrden.refetch} />
                <Button variant="outlined" sx={{ ...GHOST_BTN_SX, mt: 2 }} onClick={() => navigate(rutaDeRegreso)}>{textoDeRegreso}</Button>
            </Container>
        );
    }

    if (!cargada) return <PantallaEsqueleto />;

    const unidad = ordenDeCaja || (selectedTruck ? `Camión ${selectedTruck.label}` : 'Sin unidad');

    return (
        <Box sx={PAGE_SHELL_SX}>
            <Stack direction="row" justifyContent="space-between" alignItems="flex-end" mb={4} flexWrap="wrap" gap={2}>
                <Box>
                    <Stack direction="row" spacing={1.5} alignItems="center" sx={PAGE_TITLE_SX}>
                        <Typography variant="h4" component="h1" fontWeight={650} color={COLOR.TINTA}>
                            Orden de servicio #{orderId}
                        </Typography>
                        <ChipEstatusOrden estatus={estatusOrden} />
                    </Stack>
                    <Typography variant="body2" color={COLOR.APAGADO} sx={{ mt: 0.5 }}>
                        <Box component="strong" sx={{ color: COLOR.TINTA, fontWeight: 600 }}>{unidad}</Box> · Agrega un servicio por cada reparación.
                    </Typography>
                </Box>
                <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate(rutaDeRegreso)} sx={GHOST_BTN_SX}>
                    {textoDeRegreso}
                </Button>
            </Stack>

            <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} alignItems="flex-start">
                <Box sx={{ flex: '1 1 auto', minWidth: 0, width: '100%' }}>
                    <Paper elevation={0} sx={{ ...CARD_SX, bgcolor: COLOR.BLANCO, mb: 2 }}>
                        <Typography variant="overline" sx={SECTION_LABEL_SX}>Datos generales</Typography>
                        <Stack direction="row" spacing={2} sx={{ mt: 1.5 }} flexWrap="wrap" useFlexGap>
                            {ordenDeCaja ? (
                                <TextField size="small" label="Unidad" value={ordenDeCaja} disabled sx={{ width: 180 }} />
                            ) : (
                                <SelectorBusqueda
                                    label="Camión"
                                    recientes="camiones" options={truckOptions}
                                    value={selectedTruck}
                                    onChange={setSelectedTruck}
                                    sx={{ width: 180 }}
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

                    <ServiciosDeOrden servicios={services} onCambiar={actualizarServicio} onQuitar={quitarServicio} />

                    <Collapse in={nuevoAbierto} unmountOnExit>
                        <Paper elevation={0} sx={{ ...CARD_SX, bgcolor: COLOR.BLANCO, mb: 2, borderStyle: 'dashed', borderColor: COLOR.BORDE_FUERTE }}>
                            <Typography variant="overline" sx={SECTION_LABEL_SX}>Nuevo servicio</Typography>

                            <SelectorBusqueda
                                permitirCrear
                                label="Tipo de reparación"
                                placeholder="Selecciona o escribe una nueva"
                                options={repairTypes}
                                value={tipoReparacion}
                                onChange={setTipoReparacion}
                                onCrear={handleCreateRepair}
                                sx={{ mt: 1.5, mb: 2 }}
                            />

                            <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
                                <TextField
                                    select size="small" label="Mantenimiento" sx={{ minWidth: 150 }}
                                    value={tipoMantenimiento} onChange={e => setTipoMantenimiento(e.target.value)}
                                >
                                    <MenuItem value="Correctivo">Correctivo</MenuItem>
                                    <MenuItem value="Preventivo">Preventivo</MenuItem>
                                </TextField>
                                <TextField
                                    select size="small" label="Mantenimiento realizado" sx={{ minWidth: 190 }}
                                    value={origenServicio} onChange={e => setOrigenServicio(e.target.value)}
                                >
                                    <MenuItem value="Interno">Interno</MenuItem>
                                    <MenuItem value="Externo">Externo</MenuItem>
                                </TextField>
                                <TextField
                                    size="small" label="Costo mano de obra" type="number" sx={{ minWidth: 170 }}
                                    value={costoMO} onChange={e => setCostoMO(e.target.value)}
                                    InputProps={{ startAdornment: <Typography sx={{ mr: 0.5, color: COLOR.TENUE }}>$</Typography> }}
                                />
                            </Stack>

                            <Divider sx={{ my: 2 }} />

                            <FormControlLabel
                                control={<Switch size="small" checked={usarItems} onChange={e => setUsarItems(e.target.checked)} />}
                                label={<Typography variant="body2" fontWeight={600} color={COLOR.TEXTO}>Usar refacciones del inventario</Typography>}
                            />

                            {usarItems && (
                                <Box sx={{ mt: 1.5, p: 2, borderRadius: 2, border: `1px dashed ${COLOR.BORDE_FUERTE}`, bgcolor: COLOR.LIENZO }}>
                                    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                                        <SelectorBusqueda
                                            label="Artículo"
                                            placeholder="Buscar artículo…"
                                            options={invOptions}
                                            value={itemSeleccionado}
                                            onChange={setItemSeleccionado}
                                            isLoading={itemsLoading}
                                            sx={{ flex: '1 1 260px' }}
                                        />
                                        <TextField
                                            size="small" label="Cant." type="number" sx={{ width: 90 }}
                                            value={cant} onChange={e => setCant(e.target.value)}
                                        />
                                        <Button size="small" variant="outlined" sx={GHOST_BTN_SX} onClick={() => addItemToPending('consumible')}>
                                            Consumible
                                        </Button>
                                        <Button size="small" variant="contained" sx={{ ...DARK_BTN_SX, px: 2 }} onClick={() => addItemToPending('refaccion')}>
                                            Refacción
                                        </Button>
                                    </Stack>

                                    {pendItems.length > 0 && (
                                        <Box sx={{ mt: 1.5 }}>
                                            <ConceptosDeServicio
                                                detalles={pendItems}
                                                onQuitar={(uid) => setPendItems(p => p.filter(x => x.uid !== uid))}
                                            />
                                        </Box>
                                    )}
                                </Box>
                            )}

                            <Stack direction="row" justifyContent="flex-end" spacing={1} sx={{ mt: 2 }}>
                                <Button color="inherit" onClick={() => { limpiarNuevo(); setNuevoAbierto(false); }} sx={{ textTransform: 'none' }}>
                                    Cancelar
                                </Button>
                                <Button variant="contained" startIcon={<AddIcon />} onClick={agregarServicio} sx={{ ...DARK_BTN_SX, px: 2.5 }}>
                                    Agregar a la orden
                                </Button>
                            </Stack>
                        </Paper>
                    </Collapse>

                    {!nuevoAbierto && (
                        <Button
                            startIcon={<AddIcon />}
                            onClick={() => setNuevoAbierto(true)}
                            sx={{ textTransform: 'none', fontWeight: 600 }}
                        >
                            Agregar otro servicio
                        </Button>
                    )}
                </Box>

                <Paper elevation={0} sx={{ ...CARD_SX, bgcolor: COLOR.BLANCO, width: { xs: '100%', md: 320 }, flexShrink: 0, position: { md: 'sticky' }, top: 16 }}>
                    <Typography variant="overline" sx={SECTION_LABEL_SX}>Detalle de orden</Typography>

                    <Stack spacing={1} sx={{ mt: 1.5, mb: 2, maxHeight: '50vh', overflowY: 'auto' }}>
                        {services.length === 0 && (
                            <Typography variant="body2" sx={{ fontStyle: 'italic', color: COLOR.TENUE }}>
                                No hay servicios en la orden.
                            </Typography>
                        )}
                        <ListaViva>
                            {services.map((s, idx) => (
                                <Stack key={s.id_local} direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                                    <Typography variant="body2" color={COLOR.TEXTO} noWrap sx={{ maxWidth: 190 }} title={s.tipo_reparacion}>
                                        {idx + 1}. {s.tipo_reparacion || 'Sin descripción'}
                                    </Typography>
                                    <Typography variant="body2" fontWeight={600} color={COLOR.TINTA} sx={NUMERO_SX}>
                                        {moneda((s.costo_mano_obra || 0) + totalDeConceptos(s.detalles))}
                                    </Typography>
                                </Stack>
                            ))}
                        </ListaViva>
                    </Stack>

                    <Divider />

                    <Stack direction="row" justifyContent="space-between" alignItems="baseline" sx={{ mt: 2 }}>
                        <Typography variant="body2" color={COLOR.APAGADO}>Total</Typography>
                        <Typography variant="h5" fontWeight={650} color={COLOR.TINTA} sx={NUMERO_SX}>{moneda(totalGeneral)}</Typography>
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
