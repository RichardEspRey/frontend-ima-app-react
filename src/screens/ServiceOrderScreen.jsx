import React, { useMemo, useRef, useState, useEffect } from "react";
import { 
  Box, Container, Grid, Paper, Typography, TextField, Button, 
  MenuItem, Divider, FormControlLabel, Switch, IconButton, 
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Chip, Stack, InputAdornment
} from "@/components/ui/piezas";
import { Delete as DeleteIcon, Save as SaveIcon, AddCircle as AddCircleIcon } from '../components/ui/iconos';
import { fechaISOLocal } from '../utils/fechas';
import Swal from '@/components/ui/dialogo';
import { useNavigate } from "react-router-dom";
import { Select, CreatableSelect } from '@/components/ui/listaDesplegable';

import useFetchInventoryItems from "../hooks/expense_hooks/useFetchInventoryItems";
import useFetchRepairTypes from "../hooks/service_order/useFetchRepairTypes";
import { avisarFallo } from '../utils/avisarFallo';
import { mensajeDeError } from '../utils/errores';
import { nuevaClaveEnvio } from '../utils/claveEnvio';
import { ListaViva } from '@/components/ui/listaViva';
import { Suelto } from '@/components/ui/estado';

const apiHost = import.meta.env.VITE_API_HOST;

const customSelectStyles = { menu: (base) => ({ ...base, zIndex: 9999 }) };

const money = (v) => new Intl.NumberFormat("es-MX", { style: "currency", currency: "USD" }).format(Number(v || 0));

export default function ServiceOrderScreen() {
    const navigate = useNavigate();
    const claveEnvio = useRef(nuevaClaveEnvio());

    // --- Hooks ---
    const { inventoryItems, loading: itemsLoading } = useFetchInventoryItems();
    const { repairTypes, refetchRepairTypes } = useFetchRepairTypes(); 
    const [trucks, setTrucks] = useState([]);

    // Cargar Camiones
    useEffect(() => {
        const fetchTrucks = async () => {
            const formData = new FormData();
            formData.append("op", "getTrucks");
            try {
                const res = await fetch(`${apiHost}/service_order.php`, { method: "POST", body: formData });
                const json = await res.json();
                if (json.status === "success") setTrucks(json.data || []);
            } catch (e) { avisarFallo('No se pudieron cargar los camiones', e); }
        };
        fetchTrucks();
    }, []);

    // --- Estados Generales ---
    const [selectedTruck, setSelectedTruck] = useState(null);
    const [dateForm, setDateForm] = useState(() => fechaISOLocal());
    const [tipoCambioOrden, setTipoCambioOrden] = useState("");
    
    // --- Estados Builder (Servicio actual) ---
    const [tipoMantenimiento, setTipoMantenimiento] = useState("Correctivo");
    const [origenServicio, setOrigenServicio] = useState("Interno");
    const [tipoReparacion, setTipoReparacion] = useState(null);
    const [costoMO, setCostoMO] = useState("");
    const [usarItems, setUsarItems] = useState(false);

    // Items Builder
    const [itemSeleccionado, setItemSeleccionado] = useState(null);
    const [cant, setCant] = useState(1);
    const [pendItems, setPendItems] = useState([]);
    
    // Lista de Servicios (Ticket)
    const [services, setServices] = useState([]);
    const [saving, setSaving] = useState(false);
    const seq = useRef(1);

    // --- Memos ---
    const truckOptions = useMemo(() => trucks.map(t => ({ value: t.value, label: t.label })), [trucks]);
    const invOptions = useMemo(() => inventoryItems.map(it => ({
        value: it.value, label: it.label,
        costo_unidad: parseFloat(it.costo_unidad || 0),
        cantidad_stock: parseInt(it.cantidad_stock || 0, 10),
    })), [inventoryItems]);

    const stockSelected = itemSeleccionado?.cantidad_stock || 0;

    // --- Handlers ---
    const addItemToPending = (tipo) => {
        if (!itemSeleccionado || !cant || cant <= 0) return;
        setPendItems(prev => [...prev, {
            uid: Date.now() + Math.random(),
            item_id: itemSeleccionado.value,
            descripcion: itemSeleccionado.label,
            tipo, 
            cantidad: Number(cant),
            costo_unitario: itemSeleccionado.costo_unidad,
            subtotal: Number(cant) * itemSeleccionado.costo_unidad
        }]);
        setItemSeleccionado(null);
        setCant(1);
    };

    const agregarServicio = () => {
        if (!selectedTruck) return Swal.fire("Falta el camión", "Selecciona un camión", "warning");
        if (!tipoReparacion) return Swal.fire("Falta la reparación", "Selecciona el tipo de reparación", "warning");
        
        setServices(prev => [...prev, {
            id: seq.current++,
            tipo_mantenimiento: tipoMantenimiento,
            origen_servicio: origenServicio,
            tipo_reparacion_label: tipoReparacion.label,
            costo_mano_obra: Number(costoMO || 0),
            items: usarItems ? [...pendItems] : []
        }]);
        
        setTipoReparacion(null);
        setCostoMO("");
        setPendItems([]);
        setUsarItems(false);
    };

    const handleCreateRepair = (val) => setTipoReparacion({label: val, value: val});

    const totalGeneral = useMemo(() => services.reduce((acc, s) => {
        const itemsTotal = s.items.reduce((a, i) => a + i.subtotal, 0);
        return acc + itemsTotal + s.costo_mano_obra;
    }, 0), [services]);

    const enviarOrden = async () => {
        if (services.length === 0) return Swal.fire("Sin servicios", "Agrega al menos un servicio", "warning");
        setSaving(true);
        
        const payload = {
            truck_id: selectedTruck.value,
            fecha: dateForm,
            tipo_cambio: tipoCambioOrden,
            servicios: services
        };

        const fd = new FormData();
        fd.append("op", "AltaOrden");
        fd.append("clave_envio", claveEnvio.current);
        fd.append("truck_id", payload.truck_id);
        fd.append("fecha", payload.fecha);
        if(payload.tipo_cambio) fd.append("tipo_cambio", payload.tipo_cambio);
        fd.append("servicios", JSON.stringify(payload.servicios));

        try {
            const res = await fetch(`${apiHost}/service_order.php`, { method: "POST", body: fd });
            const json = await res.json();
            if (json.status === "success") {
                Swal.fire(json.ya_existia ? "La orden ya estaba guardada; no se duplicó" : "Orden creada", `Folio: ${json.id_orden}`, "success");
                navigate('/admin-service-order');
            } else {
                throw new Error(json.message);
            }
        } catch (e) {
            Swal.fire('No se pudo completar la operación', mensajeDeError(e), "error");
        } finally {
            setSaving(false);
        }
    };

    return (
        <Container maxWidth={false} disableGutters sx={{ pb: 4 }}>
            <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box>
                    <Typography variant="h4" component="h1" fontWeight={650} color="text.primary">Nueva orden de servicio</Typography>
                </Box>
                <Button variant="outlined" color="inherit" onClick={() => navigate('/admin-service-order')}>
                    Cancelar
                </Button>
            </Box>

            <Grid container spacing={3}>
                <Grid size={{ xs: 12, lg: 8 }}>
                    
                    <Paper sx={{ p: 3, mb: 3, borderRadius: 2 }} variant="outlined">
                        <Typography variant="h6" gutterBottom fontWeight={600} color="text.primary">Datos generales</Typography>
                        <Grid container spacing={2}>
                            <Grid size={{ xs: 12, md: 4 }}>
                                <Typography variant="caption" component="span" sx={{ display: 'block', mb: 0.75, fontWeight: 550, color: 'var(--fg-muted)' }}>Camión</Typography>
                                <Select 
                                    recientes="camiones" options={truckOptions} 
                                    value={selectedTruck} 
                                    onChange={setSelectedTruck} 
                                    placeholder="Seleccionar…" 
                                    styles={customSelectStyles}
                                />
                            </Grid>
                            <Grid size={{ xs: 12, md: 4 }}>
                                <TextField label="Fecha"
                                    type="date" 
                                    fullWidth 
                                    value={dateForm} 
                                    onChange={e => setDateForm(e.target.value)} 
                                />
                            </Grid>
                            <Grid size={{ xs: 12, md: 4 }}>
                                <TextField label="Tipo de cambio (opcional)"
                                    type="number" 
                                    fullWidth 
                                    placeholder="Ej. 18.50"
                                    value={tipoCambioOrden} 
                                    onChange={e => setTipoCambioOrden(e.target.value)} 
                                    InputProps={{ startAdornment: <InputAdornment position="start">$</InputAdornment> }}
                                />
                            </Grid>
                        </Grid>
                    </Paper>

                    <Paper sx={{ p: 3, borderRadius: 2 }} variant="outlined">
                        <Typography variant="h6" fontWeight={600} gutterBottom color="text.primary">
                            Agregar servicio
                        </Typography>
                        
                        <Grid container spacing={2} sx={{ mt: 0 }} alignItems="end">
                            <Grid size={{ xs: 12, md: 4 }}>
                                <TextField 
                                    select label="Tipo mantenimiento" fullWidth 
                                    value={tipoMantenimiento} onChange={e => setTipoMantenimiento(e.target.value)}
                                >
                                    <MenuItem value="Correctivo">Correctivo</MenuItem>
                                    <MenuItem value="Preventivo">Preventivo</MenuItem>
                                </TextField>
                            </Grid>
                            
                            <Grid size={{ xs: 12, md: 4 }}>
                                <TextField 
                                    select label="Mantenimiento realizado" fullWidth 
                                    value={origenServicio} onChange={e => setOrigenServicio(e.target.value)}
                                >
                                    <MenuItem value="Interno">Interno</MenuItem>
                                    <MenuItem value="Externo">Externo</MenuItem>
                                </TextField>
                            </Grid>

                            <Grid size={{ xs: 12, md: 4 }}>
                                <TextField 
                                    label="Costo mano obra" type="number" fullWidth 
                                    value={costoMO} onChange={e => setCostoMO(e.target.value)}
                                    InputProps={{ startAdornment: <InputAdornment position="start">$</InputAdornment> }} 
                                />
                            </Grid>

                            <Grid size={{ xs: 12 }}>
                                <Typography variant="caption" component="span" sx={{ display: 'block', mb: 0.75, fontWeight: 550, color: 'var(--fg-muted)' }}>Tipo de reparación</Typography>
                                <CreatableSelect
                                    isClearable
                                    options={repairTypes}
                                    value={tipoReparacion}
                                    onChange={setTipoReparacion}
                                    onCreateOption={handleCreateRepair}
                                    placeholder="Selecciona o escribe una nueva"
                                    styles={customSelectStyles}
                                />
                            </Grid>
                        </Grid>

                        <Divider sx={{ my: 3 }} />

                        <FormControlLabel
                            control={<Switch checked={usarItems} onChange={e => setUsarItems(e.target.checked)} />}
                            label={<Typography fontWeight={600}>Agregar refacciones</Typography>}
                        />

                        {usarItems && (
                            <Box sx={{ mt: 2, p: 2, bgcolor: 'var(--surface-3)', borderRadius: 2 }}>
                                <Grid container spacing={2} alignItems="flex-end">
                                    <Grid size={{ xs: 12, md: 6 }}>
                                        <Typography variant="caption" component="span" sx={{ display: 'block', mb: 0.75, fontWeight: 550, color: 'var(--fg-muted)' }}>Artículo</Typography>
                                        <Select 
                                            options={invOptions} 
                                            value={itemSeleccionado} 
                                            onChange={setItemSeleccionado} 
                                            placeholder="Buscar en inventario…" 
                                            isLoading={itemsLoading}
                                            styles={customSelectStyles}
                                        />
                                        <Typography variant="caption" color="text.secondary">Stock: {stockSelected}</Typography>
                                    </Grid>
                                    <Grid size={{ xs: 6, md: 2 }}>
                                        <TextField label="Cant." type="number" size="small" fullWidth value={cant} onChange={e => setCant(e.target.value)} />
                                    </Grid>
                                    <Grid size={{ xs: 6, md: 4 }}>
                                        <Stack direction="row" spacing={1}>
                                            <Button variant="outlined" fullWidth onClick={() => addItemToPending('consumible')}>Consumible</Button>
                                            <Button variant="contained" fullWidth onClick={() => addItemToPending('refaccion')}>Refacción</Button>
                                        </Stack>
                                    </Grid>
                                </Grid>

                                {pendItems.length > 0 && (
                                    <TableContainer component={Paper} sx={{ mt: 2 }} variant="outlined">
                                        <Table size="small">
                                            <TableHead>
                                                <TableRow sx={{ bgcolor: 'var(--surface-4)' }}>
                                                    <TableCell>Desc</TableCell>
                                                    <TableCell>Tipo</TableCell>
                                                    <TableCell align="right">Cant</TableCell>
                                                    <TableCell align="right">$$</TableCell>
                                                    <TableCell align="center">X</TableCell>
                                                </TableRow>
                                            </TableHead>
                                            <TableBody>
                                                {pendItems.map(it => (
                                                    <TableRow key={it.uid}>
                                                        <TableCell>{it.descripcion}</TableCell>
                                                        <TableCell><Suelto>{it.tipo}</Suelto></TableCell>
                                                        <TableCell align="right">{it.cantidad}</TableCell>
                                                        <TableCell align="right">{money(it.subtotal)}</TableCell>
                                                        <TableCell align="center">
                                                            <IconButton aria-label="Eliminar" size="small" color="error" onClick={() => setPendItems(p => p.filter(x => x.uid !== it.uid))}>
                                                                <DeleteIcon fontSize="small" />
                                                            </IconButton>
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </TableContainer>
                                )}
                            </Box>
                        )}

                        <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
                            <Button 
                                variant="contained" 
                                startIcon={<AddCircleIcon />} 
                                onClick={agregarServicio}
                            >
                                Agregar a la orden
                            </Button>
                        </Box>
                    </Paper>
                </Grid>

                <Grid size={{ xs: 12, lg: 4 }}>
                    <Paper sx={{ p: 3, borderRadius: 2, position: 'sticky', top: 20 }} variant="outlined">
                        <Typography variant="h6" fontWeight={650} gutterBottom>Detalle de orden</Typography>

                        <Box sx={{ maxHeight: '60vh', overflowY: 'auto', pr: 1 }}>
                            {services.length === 0 ? (
                                <Typography color="text.secondary" variant="body2" align="center" py={4}>
                                    No hay servicios agregados.
                                </Typography>
                            ) : (
                                <Stack spacing={2}>
                                    <ListaViva>
                                        {services.map((s, idx) => (
                                            <Paper key={s.id} variant="outlined" sx={{ p: 2, position: 'relative', bgcolor: 'var(--surface-2)' }}>
                                                <IconButton aria-label="Eliminar" 
                                                    size="small" 
                                                    color="error" 
                                                    sx={{ position: 'absolute', top: 5, right: 5 }} 
                                                    onClick={() => setServices(prev => prev.filter(x => x.id !== s.id))}
                                                >
                                                    <DeleteIcon fontSize="small" />
                                                </IconButton>
                                            
                                                <Typography variant="subtitle2" fontWeight={600}>Servicio #{idx + 1}</Typography>
                                                <Typography variant="body2" sx={{ mt: 0.5 }}>
                                                    {s.tipo_mantenimiento} — <b>{s.origen_servicio}</b>
                                                </Typography>
                                                <Typography variant="body2" color="text.secondary" fontWeight={500}>
                                                    {s.tipo_reparacion_label}
                                                </Typography>
                                            
                                                <Stack direction="row" justifyContent="space-between" mt={1}>
                                                    <Typography variant="caption">Mano de obra:</Typography>
                                                    <Typography variant="caption" fontWeight={600}>{money(s.costo_mano_obra)}</Typography>
                                                </Stack>
                                            
                                                {s.items.length > 0 && (
                                                    <Box mt={1} pt={1} borderTop="1px dashed var(--line-strong)">
                                                        <Typography variant="caption" color="text.secondary">
                                                            {s.items.length} Refacciones/Consumibles
                                                        </Typography>
                                                    </Box>
                                                )}
                                            </Paper>
                                        ))}
                                    </ListaViva>
                                </Stack>
                            )}
                        </Box>

                        <Box sx={{ mt: 3, pt: 2, borderTop: '1px solid var(--line)' }}>
                            <Stack direction="row" justifyContent="space-between" alignItems="center">
                                <Typography variant="body2" color="var(--fg-muted)">Total general</Typography>
                                <Typography variant="h5" fontWeight={650} color="text.primary">
                                    {money(totalGeneral)}
                                </Typography>
                            </Stack>
                        </Box>

                        <Button 
                            fullWidth 
                            variant="contained" 
                            sx={{ mt: 2 }}
                            loading={saving} disabled={services.length === 0}
                            onClick={enviarOrden}
                            startIcon={<SaveIcon />}
                        >
                            Guardar orden
                        </Button>
                    </Paper>
                </Grid>
            </Grid>
        </Container>
    );
}