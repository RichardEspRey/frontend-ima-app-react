import { useMemo, useRef, useState, useEffect } from "react";
import { Box, Button, Container, Divider, Paper, Stack, TextField, Typography } from "../../shared/ui/piezas";
import { Save as SaveIcon, ArrowBack as ArrowBackIcon } from "../../shared/ui/iconos";
import { useNavigate, useParams } from "react-router-dom";

import {
  etiquetaUnidad,
  origenDeServicio,
  separarManoDeObra,
  totalDeConceptos,
  useActualizarOrden,
  useCamionesDeOrden,
  useOrden,
} from "../../entities/service-order";
import { PERMISOS, usePermisos } from "../../shared/auth";
import { problemaDeFechas } from "../../shared/lib/fechas";
import { hoyLocal, moneda } from "../../shared/lib/formato";
import { PantallaEsqueleto,
    CARD_SX, COLOR, DARK_BTN_SX, EstadoError, GHOST_BTN_SX, PAGE_SHELL_SX,
    PAGE_TITLE_SX, SECTION_LABEL_SX, SelectorBusqueda, notify,
} from "../../shared/ui";
import {
  GastosServicio, conceptosDeGastos, gastoIncompleto, totalDeGastos, useGastosDeOrden,
} from "../../features/maintenance";
import { EstadoOrden, ServiciosDeOrden } from "../../features/service-order";
import { ListaViva } from "../../shared/ui/ListaViva";

const RUTA_ORDENES = "/mantenimiento?pestana=ordenes";
const RUTA_GASTOS = "/admin-gastos-generales";

const NUMERO_SX = { fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' };

/**
 * Edición de una orden de servicio existente.
 *
 * La orden llega completa de `mtto.php`: cada servicio con la reparación de la
 * que salió y cada concepto con su categoría y su gasto. Los servicios que ya
 * tiene se editan ahí mismo y se les pueden agregar gastos, aunque la orden ya
 * esté completada; no se agregan servicios. Al guardar o cancelar se vuelve a la pestaña de
 * órdenes de Correctivos. Se ve igual que el armado de una orden nueva: una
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

    const { categorias, registrar } = useGastosDeOrden();
    const { data: trucks = [] } = useCamionesDeOrden();
    const consultaOrden = useOrden(orderId);
    const actualizar = useActualizarOrden();
    const [cargada, setCargada] = useState(false);

    const [selectedTruck, setSelectedTruck] = useState(null);
    const [ordenDeCaja, setOrdenDeCaja] = useState(null);
    const [estatusOrden, setEstatusOrden] = useState('');
    const [dateForm, setDateForm] = useState("");
    const [tipoCambioOrden, setTipoCambioOrden] = useState("");

    const [services, setServices] = useState([]);
    const [saving, setSaving] = useState(false);
    const seq = useRef(1);

    const truckOptions = useMemo(() => trucks.map(t => ({ value: t.value, label: t.label })), [trucks]);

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
                gastos: [],
            };
        }));
        setCargada(true);
    }, [consultaOrden.data, cargada]);

    const actualizarServicio = (idLocal, cambios) =>
        setServices(prev => prev.map(x => (x.id_local === idLocal ? { ...x, ...cambios } : x)));

    const quitarServicio = (idLocal) => setServices(prev => prev.filter(x => x.id_local !== idLocal));

    const totalGeneral = useMemo(() => services.reduce(
        (acc, s) => acc + totalDeConceptos(s.detalles) + totalDeGastos(s.gastos) + (s.costo_mano_obra || 0), 0), [services]);

    const guardarCambios = async () => {
        if (!dateForm) return notify.aviso("", "Falta la fecha");

        const gastosNuevos = services.flatMap(s => s.gastos);
        if (gastosNuevos.some(gastoIncompleto)) {
            return notify.aviso("Cada gasto requiere país, y cada concepto requiere categoría, descripción y cantidad.", "Falta completar el gasto");
        }
        const problema = problemaDeFechas(gastosNuevos.flatMap(gasto => [
            { etiqueta: "fecha del ticket", fecha: gasto.fecha_ticket },
            { etiqueta: "fecha contable", fecha: gasto.fecha_gasto },
        ]));
        if (problema) return notify.aviso(problema.texto, problema.titulo);

        setSaving(true);

        const armarServicios = (conGastos) => conGastos.map(s => {
            const detallesFinales = [...s.detalles, ...conceptosDeGastos(s.gastos, categorias)];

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
            const conGastos = await Promise.all(services.map(async s => ({ ...s, gastos: await registrar(s.gastos) })));
            await actualizar.mutateAsync({
                ordenId: orderId,
                orden: {
                    fecha: dateForm,
                    truck_id: selectedTruck ? selectedTruck.value : null,
                    tipo_cambio: tipoCambioOrden,
                },
                servicios: armarServicios(conGastos),
            });
            notify.exito(gastosNuevos.length > 0 ? "El gasto también quedó en el Administrador de gastos." : "", "Orden actualizada");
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
                        <EstadoOrden estatus={estatusOrden} />
                    </Stack>
                    <Typography variant="body2" color={COLOR.APAGADO} sx={{ mt: 0.5 }}>
                        <Box component="strong" sx={{ color: COLOR.TINTA, fontWeight: 600 }}>{unidad}</Box> · Corrige los datos de la orden o agrega gastos a sus servicios.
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

                    <ServiciosDeOrden
                        servicios={services}
                        onCambiar={actualizarServicio}
                        onQuitar={quitarServicio}
                        totalExtraDe={(s) => totalDeGastos(s.gastos)}
                        pieDe={(s) => (
                            <GastosServicio
                                etiqueta="Gastos nuevos"
                                gastos={s.gastos}
                                fecha={hoyLocal()}
                                categorias={categorias}
                                onCambiar={(gastos) => actualizarServicio(s.id_local, { gastos })}
                            />
                        )}
                    />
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
                                        {moneda((s.costo_mano_obra || 0) + totalDeConceptos(s.detalles) + totalDeGastos(s.gastos))}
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
