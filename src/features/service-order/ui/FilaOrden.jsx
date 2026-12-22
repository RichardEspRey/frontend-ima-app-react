import React, { useState, useMemo } from 'react';
import {
  TableCell,
  TableRow,
  Paper,
  Button,
  Typography,
  IconButton,
  Collapse,
  Chip,
  Stack,
  Box,
  Tooltip,
} from '../../../shared/ui/piezas';
import {
  KeyboardArrowDown as KeyboardArrowDownIcon,
  KeyboardArrowUp as KeyboardArrowUpIcon,
  DeleteOutline as DeleteOutlineIcon,
  EditOutlined as EditOutlinedIcon,
  VisibilityOutlined as VisibilityOutlinedIcon,
} from '../../../shared/ui/iconos';
import {
    CELL_STRONG_SX, CELL_SX, CELL_MUTED_SX, GHOST_BTN_SX, ICON_BTN_SX, SECTION_LABEL_SX,
    CHIP_OK_SX, CHIP_WARN_SX, CHIP_INFO_SX, CHIP_SX,
} from '../../../shared/ui/estilos';
import { TINTE } from '../../../shared/ui/tokens';

const money = (v) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, currencyDisplay: 'symbol' })
    .format(Number(v || 0));

const NUMERO_SX = { fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' };

const ESTATUS = {
    abierta: { chip: CHIP_WARN_SX, acento: 'var(--amber-500)' },
    pendiente: { chip: CHIP_INFO_SX, acento: 'var(--blue-500)' },
    completado: { chip: CHIP_OK_SX, acento: 'var(--green-500)' },
};

const CHIP_NEUTRO_SX = { ...CHIP_SX, bgcolor: 'var(--surface-2)', color: 'var(--fg-muted)', border: '1px solid var(--line)' };

const CHIP_EXTERNO_SX = {
    ...CHIP_SX, bgcolor: TINTE.VIOLETA.fondo, color: TINTE.VIOLETA.texto, border: `1px solid ${TINTE.VIOLETA.borde}`,
};

const MANTENIMIENTO_CHIP = { correctivo: CHIP_WARN_SX, preventivo: CHIP_INFO_SX };

const EDITAR_BTN_SX = { ...GHOST_BTN_SX, px: 1.5, py: 0.4, fontSize: '0.78rem' };

const BORRAR_BTN_SX = {
    ...ICON_BTN_SX,
    borderRadius: 2,
    color: 'var(--red-700)',
    borderColor: 'var(--red-200)',
    '&:hover': { bgcolor: 'var(--red-50)', borderColor: 'var(--red-300)' },
};

/**
 * Si el concepto es mano de obra: cuenta su costo una vez, sin multiplicar.
 *
 * @param {object} detalle El concepto.
 * @returns {boolean} Si es mano de obra.
 */
const esManoDeObra = (detalle) => String(detalle?.tipo_detalle || '').toLowerCase() === 'mano de obra';

/**
 * Lo que suma un concepto: el costo si es mano de obra, costo por cantidad si no.
 *
 * @param {object} detalle El concepto.
 * @returns {number} El subtotal.
 */
const subtotalDetalle = (detalle) => {
    const costo = parseFloat(detalle?.costo ?? 0) || 0;
    const cantidad = parseFloat(detalle?.cantidad ?? 0) || 0;
    return esManoDeObra(detalle) ? costo : costo * cantidad;
};

/**
 * Mano de obra y refacciones de una lista de conceptos.
 *
 * @param {Array.<object>} detalles Los conceptos.
 * @returns {{mo: number, items: number}} Los dos totales.
 */
const totalesDe = (detalles) =>
    (detalles ?? []).reduce((acc, d) => {
        const sub = subtotalDetalle(d);
        return esManoDeObra(d) ? { ...acc, mo: acc.mo + sub } : { ...acc, items: acc.items + sub };
    }, { mo: 0, items: 0 });

/**
 * El chip y el color de acento de un estatus de orden o servicio.
 *
 * @param {string} valor El estatus.
 * @returns {(object|undefined)} Su aspecto, o nada si no se conoce.
 */
const estatusDe = (valor) => ESTATUS[String(valor || '').toLowerCase()];

/**
 * El texto del chip de servicios: «2 servicios», o «1 de 4 servicios» cuando
 * el filtro de reparación dejó fuera algunos.
 *
 * @param {number} visibles Servicios que se muestran.
 * @param {number} [totales] Servicios que tiene la orden, si el filtro la recortó.
 * @returns {string} La etiqueta.
 */
const etiquetaServicios = (visibles, totales) => {
    if (!visibles) return 'Sin servicios';
    if (totales && totales > visibles) return `${visibles} de ${totales} servicios`;
    return `${visibles} servicio${visibles > 1 ? 's' : ''}`;
};

/**
 * Un dato con su etiqueta en mayúsculas, como en las tarjetas de Viajes.
 *
 * @param {object} props Propiedades del componente.
 * @param {string} props.etiqueta La etiqueta.
 * @param {object} props.children El valor.
 * @returns {object} El dato renderizado.
 */
const Dato = ({ etiqueta, children }) => (
    <Box sx={{ minWidth: 0 }}>
        <Typography variant="caption" sx={{ ...SECTION_LABEL_SX, display: 'block' }}>
            {etiqueta}
        </Typography>
        <Box sx={{ mt: 0.25 }}>{children}</Box>
    </Box>
);

/**
 * La tarjeta de un servicio: reparación, mantenimiento, mantenimiento realizado,
 * sus conceptos y su total.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.servicio El servicio con sus `detalles`.
 * @param {number} props.indice Su posición en la orden.
 * @returns {object} La tarjeta renderizada.
 */
const TarjetaServicio = ({ servicio, indice }) => {
    const detalles = servicio?.detalles ?? [];
    const totales = totalesDe(detalles);
    const estatus = estatusDe(servicio.estatus);
    const origen = servicio.origen_servicio;

    return (
        <Paper
            elevation={0}
            sx={{ minWidth: 340, maxWidth: 400, flex: '0 0 auto', border: '1px solid var(--line)', borderRadius: 2, bgcolor: 'var(--surface)', display: 'flex', flexDirection: 'column' }}
        >
            <Box sx={{ p: 2, borderBottom: '1px solid var(--line)' }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                    <Typography variant="overline" sx={{ ...SECTION_LABEL_SX, lineHeight: 1.4 }}>
                        Servicio {indice + 1}
                    </Typography>
                    {servicio.estatus && <Chip size="small" label={servicio.estatus} sx={estatus?.chip || CHIP_NEUTRO_SX} />}
                </Stack>
                <Typography variant="body2" fontWeight={600} color="var(--fg)" sx={{ mb: 1.5 }}>
                    {servicio.tipo_reparacion || 'Sin reparación indicada'}
                </Typography>
                <Stack direction="row" spacing={3} flexWrap="wrap" useFlexGap>
                    <Dato etiqueta="Mantenimiento">
                        {servicio.tipo_mantenimiento
                            ? <Chip size="small" label={servicio.tipo_mantenimiento} sx={MANTENIMIENTO_CHIP[servicio.tipo_mantenimiento.toLowerCase()] || CHIP_NEUTRO_SX} />
                            : <Typography variant="body2" color="var(--fg-subtle)">—</Typography>}
                    </Dato>
                    <Dato etiqueta="Mantenimiento realizado">
                        {origen
                            ? <Chip size="small" label={origen} sx={origen.toLowerCase() === 'externo' ? CHIP_EXTERNO_SX : CHIP_NEUTRO_SX} />
                            : <Typography variant="body2" color="var(--fg-subtle)">—</Typography>}
                    </Dato>
                    {servicio.fecha_termino && (
                        <Dato etiqueta="Fecha">
                            <Typography variant="body2" sx={{ ...CELL_MUTED_SX, ...NUMERO_SX }}>{servicio.fecha_termino}</Typography>
                        </Dato>
                    )}
                </Stack>
            </Box>

            <Box sx={{ px: 2, py: 1.5, flex: 1 }}>
                {detalles.length === 0 ? (
                    <Typography variant="body2" color="var(--fg-subtle)" sx={{ py: 1 }}>Sin conceptos registrados.</Typography>
                ) : (
                    <Stack divider={<Box sx={{ borderTop: '1px dashed var(--line)' }} />}>
                        {detalles.map((det) => {
                            const isMO = esManoDeObra(det);
                            return (
                                <Stack key={det.id_detalle} direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1.5} sx={{ py: 1 }}>
                                    <Box sx={{ minWidth: 0 }}>
                                        <Typography variant="body2" sx={{ ...CELL_SX, fontWeight: 600 }} noWrap title={det.descripcion}>
                                            {det.descripcion || '—'}
                                        </Typography>
                                        <Typography variant="caption" color="var(--fg-subtle)" sx={NUMERO_SX}>
                                            {det.tipo_detalle || '—'}
                                            {!isMO && ` · ${parseFloat(det.cantidad ?? 0) || 0} × ${money(det.costo)}`}
                                        </Typography>
                                    </Box>
                                    <Typography variant="body2" fontWeight={600} color="var(--fg)" sx={NUMERO_SX}>
                                        {money(subtotalDetalle(det))}
                                    </Typography>
                                </Stack>
                            );
                        })}
                    </Stack>
                )}
            </Box>

            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: 2, py: 1.25, bgcolor: 'var(--surface-2)', borderTop: '1px solid var(--line)', borderBottomLeftRadius: 8, borderBottomRightRadius: 8 }}>
                <Typography variant="caption" color="var(--fg-subtle)" sx={NUMERO_SX}>
                    MO {money(totales.mo)} · Refacciones {money(totales.items)}
                </Typography>
                <Typography variant="body2" fontWeight={650} color="var(--fg)" sx={NUMERO_SX}>
                    {money(totales.mo + totales.items)}
                </Typography>
            </Stack>
        </Paper>
    );
};

/**
 * Una orden de servicio con sus servicios desplegables.
 *
 * El borde izquierdo y el chip dicen su estatus; al desplegarla se ven sus
 * servicios como tarjetas.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.order La orden, con sus servicios anidados.
 * @param {Function} props.onEdit Recibe el id de la orden para editarla.
 * @param {Function} props.onDelete Recibe la orden para eliminarla.
 * @returns {object} La fila y su detalle.
 */
export const FilaOrden = ({ order, onEdit, onDelete }) => {
    const [open, setOpen] = useState(false);
    const servicios = useMemo(() => order?.servicios ?? [], [order]);
    const tipoCambio = Number(order?.tipo_cambio ?? 0) || 0;
    const estatus = estatusDe(order?.estatus);
    const completada = String(order?.estatus).toLowerCase() === 'completado';

    const totalsOrder = useMemo(() => {
        const { mo, items } = servicios.reduce((acc, s) => {
            const t = totalesDe(s.detalles);
            return { mo: acc.mo + t.mo, items: acc.items + t.items };
        }, { mo: 0, items: 0 });
        return { mo, items, total: mo + items };
    }, [servicios]);

    const totalMostrado = tipoCambio > 0 ? totalsOrder.total * tipoCambio : totalsOrder.total;

    const unidad = order.nombre_camion
        ? `Camión ${order.nombre_camion}`
        : order.nombre_caja
            ? `Caja ${order.nombre_caja}`
            : null;

    return (
        <>
            <TableRow hover sx={{ '& > *': { borderBottom: open ? 'none' : undefined } }}>
                <TableCell sx={{ borderLeft: `3px solid ${estatus?.acento || '#cbd5e1'}`, pl: 1.5, width: 48 }}>
                    <IconButton size="small" onClick={() => setOpen(!open)} aria-label="Ver servicios">
                        {open ? <KeyboardArrowUpIcon fontSize="small" /> : <KeyboardArrowDownIcon fontSize="small" />}
                    </IconButton>
                </TableCell>
                <TableCell sx={{ ...CELL_STRONG_SX, ...NUMERO_SX }}>#{order.id_orden}</TableCell>
                <TableCell sx={{ ...CELL_MUTED_SX, ...NUMERO_SX }}>{order.fecha_orden}</TableCell>
                <TableCell sx={CELL_STRONG_SX}>
                    {unidad || <Typography component="span" variant="body2" color="var(--fg-subtle)">Sin unidad</Typography>}
                </TableCell>
                <TableCell>
                    {order.estatus
                        ? <Chip size="small" label={order.estatus} sx={estatus?.chip || CHIP_NEUTRO_SX} />
                        : '—'}
                </TableCell>
                <TableCell>
                    <Chip
                        size="small"
                        label={etiquetaServicios(servicios.length, order.servicios_totales)}
                        sx={CHIP_NEUTRO_SX}
                    />
                </TableCell>
                <TableCell sx={{ minWidth: 220, maxWidth: 340 }}>
                    {servicios.length === 0 ? (
                        <Typography component="span" variant="body2" color="var(--fg-subtle)">—</Typography>
                    ) : (
                        <Stack spacing={0.25}>
                            {servicios.map((svc) => (
                                <Typography
                                    key={svc.id_servicio}
                                    variant="body2"
                                    sx={{ ...CELL_SX, fontSize: '0.8rem', lineHeight: 1.35 }}
                                    noWrap
                                    title={svc.tipo_reparacion || ''}
                                >
                                    {servicios.length > 1 && <Box component="span" sx={{ color: 'var(--fg-subtle)', mr: 0.5 }}>•</Box>}
                                    {svc.tipo_reparacion || 'Sin reparación indicada'}
                                </Typography>
                            ))}
                        </Stack>
                    )}
                </TableCell>
                <TableCell align="right" sx={{ ...CELL_SX, ...NUMERO_SX }}>{money(totalsOrder.mo)}</TableCell>
                <TableCell align="right" sx={{ ...CELL_SX, ...NUMERO_SX }}>{money(totalsOrder.items)}</TableCell>
                <TableCell align="right" sx={{ ...CELL_MUTED_SX, ...NUMERO_SX }}>
                    {tipoCambio > 0 ? tipoCambio.toFixed(2) : '—'}
                </TableCell>
                <TableCell align="right" sx={{ fontWeight: 650, color: 'var(--fg)', ...NUMERO_SX }}>
                    {money(totalMostrado)}
                </TableCell>
                <TableCell align="center" sx={{ whiteSpace: 'nowrap' }}>
                    <Stack direction="row" spacing={1} justifyContent="center" alignItems="center">
                        <Button
                            size="small"
                            variant="outlined"
                            startIcon={completada ? <VisibilityOutlinedIcon sx={{ fontSize: 16 }} /> : <EditOutlinedIcon sx={{ fontSize: 16 }} />}
                            onClick={() => onEdit(order.id_orden)}
                            sx={EDITAR_BTN_SX}
                        >
                            {completada ? 'Ver' : 'Editar'}
                        </Button>
                        <Tooltip title="Eliminar orden">
                            <IconButton size="small" onClick={() => onDelete(order)} sx={BORRAR_BTN_SX}>
                                <DeleteOutlineIcon sx={{ fontSize: 18 }} />
                            </IconButton>
                        </Tooltip>
                    </Stack>
                </TableCell>
            </TableRow>

            <TableRow>
                <TableCell sx={{ p: 0, borderBottom: open ? '1px solid var(--line)' : 'none' }} colSpan={12}>
                    <Collapse in={open} timeout="auto" unmountOnExit>
                        <Box sx={{ bgcolor: 'var(--surface-2)', px: 3, py: 2.5, borderTop: '1px solid var(--line)' }}>
                            <Typography variant="overline" sx={{ ...SECTION_LABEL_SX, display: 'block', mb: 1.5 }}>
                                Servicios de la orden #{order.id_orden}
                            </Typography>

                            {servicios.length === 0 ? (
                                <Box sx={{ py: 4, textAlign: 'center', border: '1px dashed var(--line)', borderRadius: 2, bgcolor: 'var(--surface)' }}>
                                    <Typography variant="body2" color="var(--fg-subtle)">Esta orden no tiene servicios registrados.</Typography>
                                </Box>
                            ) : (
                                <Box
                                    sx={{
                                        display: 'flex',
                                        gap: 2,
                                        overflowX: 'auto',
                                        pb: 1,
                                        '&::-webkit-scrollbar': { height: 8 },
                                        '&::-webkit-scrollbar-thumb': { backgroundColor: 'var(--line-strong)', borderRadius: 8 },
                                    }}
                                >
                                    {servicios.map((svc, idx) => (
                                        <TarjetaServicio key={svc.id_servicio} servicio={svc} indice={idx} />
                                    ))}
                                </Box>
                            )}
                        </Box>
                    </Collapse>
                </TableCell>
            </TableRow>
        </>
    );
};
