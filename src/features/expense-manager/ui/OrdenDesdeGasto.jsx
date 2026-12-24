import { useMemo } from 'react';
import {
    Alert, Box, Button, Checkbox, Chip, Divider, FormControlLabel, IconButton, MenuItem, Paper, Stack,
    TextField, Typography,
} from '../../../shared/ui/piezas';
import { Add as AddIcon, DeleteOutline as DeleteOutlineIcon } from '../../../shared/ui/iconos';
import { useCamionesActivosCompletos } from '../../../entities/truck';
import { useCajasActivasCompletas } from '../../../entities/trailer';
import { UNIDAD, usePendientes } from '../../../entities/maintenance-point';
import {
    DESTINO_PENDIENTE, FUERA_DE_ORDEN, LARGO_PENDIENTE, LARGO_REPARACION, destinoDeConcepto,
    pendientesDeUnidad, reparacionDesdePendiente, reparacionNueva, totalDeOrden,
} from '../../../entities/service-order';
import { CampoNumero, Selector } from '../../../shared/ui';
import { COLOR } from '../../../shared/ui/tokens';
import { CARD_SX, SECTION_LABEL_SX, money, moneyMXN } from '../estilos';

const RECUADRO_SX = { p: 2, bgcolor: COLOR.CABECERA, borderRadius: 2, border: `1px solid ${COLOR.BORDE}` };

const UNIDADES = [
    { valor: UNIDAD.CAMION, etiqueta: 'Camión' },
    { valor: UNIDAD.CAJA, etiqueta: 'Caja' },
];

const DESTINOS = [
    { valor: DESTINO_PENDIENTE.RESUELTA, etiqueta: 'Queda resuelto' },
    { valor: DESTINO_PENDIENTE.SIGUE, etiqueta: 'Sigue pendiente' },
];

const ReparacionDeOrden = ({ reparacion, indice, puedeSeguir, disabled, onCambiar, onQuitar }) => (
    <Box sx={RECUADRO_SX}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
            <Stack direction="row" spacing={1} alignItems="center">
                <Typography variant="overline" sx={SECTION_LABEL_SX}>Reparación {indice + 1}</Typography>
                {reparacion.pendienteId && (
                    <Chip size="small" label="De pendientes" sx={{ height: 20, fontSize: '0.72rem', bgcolor: 'var(--orange-50)', color: 'var(--orange-700)' }} />
                )}
            </Stack>
            <IconButton aria-label="Quitar reparación" size="small" color="error" onClick={onQuitar} disabled={disabled}>
                <DeleteOutlineIcon fontSize="small" />
            </IconButton>
        </Stack>

        <Stack spacing={2}>
            <TextField
                fullWidth size="small" label="Qué se reparó" value={reparacion.texto} disabled={disabled}
                onChange={(e) => onCambiar({ texto: e.target.value.slice(0, LARGO_REPARACION) })}
                inputProps={{ maxLength: LARGO_REPARACION }}
            />
            <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
                <TextField
                    select size="small" label="Mantenimiento" sx={{ minWidth: 150 }} disabled={disabled}
                    value={reparacion.tipo_mantenimiento} onChange={(e) => onCambiar({ tipo_mantenimiento: e.target.value })}
                >
                    <MenuItem value="Correctivo">Correctivo</MenuItem>
                    <MenuItem value="Preventivo">Preventivo</MenuItem>
                </TextField>
                <TextField
                    select size="small" label="Origen" sx={{ minWidth: 130 }} disabled={disabled}
                    value={reparacion.origen_servicio} onChange={(e) => onCambiar({ origen_servicio: e.target.value })}
                >
                    <MenuItem value="Interno">Interno</MenuItem>
                    <MenuItem value="Externo">Externo</MenuItem>
                </TextField>
                <Box sx={{ minWidth: 230 }}>
                    <CampoNumero
                        etiqueta="Mano de obra aparte (opcional)" decimales={2} disabled={disabled}
                        value={reparacion.costo_mano_obra} onChange={(costo_mano_obra) => onCambiar({ costo_mano_obra })}
                    />
                </Box>
            </Stack>

            {reparacion.pendienteId && puedeSeguir && (
                <Box>
                    <Typography variant="body2" color={COLOR.TEXTO} fontWeight={600} sx={{ mb: 1 }}>¿Cómo queda el pendiente?</Typography>
                    <Selector
                        valor={reparacion.destino} deshabilitado={disabled} opciones={DESTINOS}
                        onChange={(destino) => onCambiar({ destino })}
                    />
                    {reparacion.destino === DESTINO_PENDIENTE.SIGUE && (
                        <TextField
                            fullWidth multiline minRows={2} size="small" label="Qué falta por hacer" sx={{ mt: 2 }}
                            value={reparacion.falta} disabled={disabled}
                            onChange={(e) => onCambiar({ falta: e.target.value.slice(0, LARGO_PENDIENTE) })}
                            helperText="Este texto reemplaza al del pendiente."
                        />
                    )}
                </Box>
            )}
        </Stack>
    </Box>
);

/**
 * La orden de servicio que nace de un gasto: la unidad, sus reparaciones y en cuál se
 * usó cada concepto. Solo captura; guardar le toca a quien la muestra.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.orden La orden que se arma (`ordenVacia`).
 * @param {Function} props.onCambiar Recibe una función `previa => nueva`.
 * @param {Array.<object>} props.conceptos Los conceptos del gasto.
 * @param {boolean} props.esMXN Si el ticket está en pesos.
 * @param {boolean} props.puedeSeguir Si el servidor sabe dejar abierta una pendiente con otro texto.
 * @param {boolean} [props.disabled] Mientras se guarda.
 * @returns {object} La sección renderizada.
 */
export const OrdenDesdeGasto = ({ orden, onCambiar, conceptos, esMXN, puedeSeguir, disabled = false }) => {
    const { data: camiones } = useCamionesActivosCompletos();
    const { data: cajas } = useCajasActivasCompletas();
    const { data: pendientes, isError: fallo, isLoading } = usePendientes(orden.unidadTipo);

    const esCaja = orden.unidadTipo === UNIDAD.CAJA;
    const unidades = useMemo(() => (esCaja
        ? (cajas ?? []).map((c) => ({ valor: c.caja_id, etiqueta: c.no_caja }))
        : (camiones ?? []).map((c) => ({ valor: c.truck_id, etiqueta: c.unidad })))
        .sort((a, b) => String(a.etiqueta).localeCompare(String(b.etiqueta), 'es', { numeric: true })),
    [esCaja, cajas, camiones]);

    const deMantenimiento = conceptos.filter((c) => c.esMantenimiento);
    const deUnidad = pendientesDeUnidad(pendientes, orden);
    const dinero = esMXN ? moneyMXN : money;

    const cambiar = (cambios) => onCambiar((previa) => ({ ...previa, ...cambios }));
    const cambiarUnidad = (cambios) => cambiar({ ...cambios, reparaciones: [], asignacion: {} });
    const agregar = (reparacion) => onCambiar((previa) => ({ ...previa, reparaciones: [...previa.reparaciones, reparacion] }));
    const quitar = (clave) => onCambiar((previa) => ({ ...previa, reparaciones: previa.reparaciones.filter((r) => r.clave !== clave) }));
    const cambiarReparacion = (clave, cambios) => onCambiar((previa) => ({
        ...previa,
        reparaciones: previa.reparaciones.map((r) => (r.clave === clave ? { ...r, ...cambios } : r)),
    }));

    return (
        <Paper sx={CARD_SX} elevation={0}>
            <Typography variant="overline" sx={SECTION_LABEL_SX}>Orden de servicio</Typography>

            <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap alignItems="flex-end" sx={{ mt: 1.5 }}>
                <Selector
                    valor={orden.unidadTipo} deshabilitado={disabled} opciones={UNIDADES}
                    onChange={(unidadTipo) => cambiarUnidad({ unidadTipo, unidadId: '' })}
                />
                <TextField
                    select size="small" label={esCaja ? 'Caja' : 'Camión'} sx={{ width: 150 }} disabled={disabled}
                    value={orden.unidadId} onChange={(e) => cambiarUnidad({ unidadId: e.target.value })}
                >
                    {unidades.map((u) => <MenuItem key={u.valor} value={u.valor}>{u.etiqueta}</MenuItem>)}
                </TextField>
                <TextField
                    size="small" type="date" label="Fecha de la orden" InputLabelProps={{ shrink: true }} sx={{ width: 180 }}
                    value={orden.fecha || ''} disabled={disabled} onChange={(e) => cambiar({ fecha: e.target.value })}
                />
            </Stack>

            {orden.unidadId && (
                <>
                    <Divider sx={{ my: 2 }} />
                    <Typography variant="body2" fontWeight={600} color={COLOR.TEXTO}>
                        Reparaciones pendientes {esCaja ? 'de la caja' : 'del camión'}
                    </Typography>
                    {fallo && <Alert severity="warning" sx={{ mt: 1 }}>No se pudieron cargar las reparaciones pendientes.</Alert>}
                    {isLoading && <Typography variant="body2" color={COLOR.APAGADO}>Cargando…</Typography>}
                    {!fallo && !isLoading && deUnidad.length === 0 && (
                        <Typography variant="body2" color={COLOR.APAGADO}>No tiene reparaciones pendientes.</Typography>
                    )}
                    {deUnidad.map((pendiente) => {
                        const clave = `pendiente-${pendiente.id}`;
                        return (
                            <FormControlLabel
                                key={pendiente.id}
                                sx={{ display: 'flex', ml: 0 }}
                                control={
                                    <Checkbox
                                        size="small" disabled={disabled}
                                        checked={orden.reparaciones.some((r) => r.clave === clave)}
                                        onChange={(e) => (e.target.checked ? agregar(reparacionDesdePendiente(pendiente)) : quitar(clave))}
                                    />
                                }
                                label={<Typography variant="body2">{pendiente.descripcion}</Typography>}
                            />
                        );
                    })}

                    <Stack spacing={2} sx={{ mt: 2 }}>
                        {orden.reparaciones.map((reparacion, indice) => (
                            <ReparacionDeOrden
                                key={reparacion.clave}
                                reparacion={reparacion}
                                indice={indice}
                                puedeSeguir={puedeSeguir}
                                disabled={disabled}
                                onCambiar={(cambios) => cambiarReparacion(reparacion.clave, cambios)}
                                onQuitar={() => quitar(reparacion.clave)}
                            />
                        ))}
                    </Stack>
                    <Button startIcon={<AddIcon />} onClick={() => agregar(reparacionNueva())} disabled={disabled} sx={{ mt: 1 }}>
                        Agregar otra reparación
                    </Button>
                </>
            )}

            {orden.reparaciones.length > 0 && deMantenimiento.length > 0 && (
                <>
                    <Divider sx={{ my: 2 }} />
                    <Typography variant="body2" fontWeight={600} color={COLOR.TEXTO} sx={{ mb: 1.5 }}>
                        ¿En qué reparación se usó cada concepto?
                    </Typography>
                    <Stack spacing={1.5}>
                        {deMantenimiento.map((concepto, indice) => (
                            <Stack key={concepto.id} direction="row" spacing={2} alignItems="center" justifyContent="space-between">
                                <Typography variant="body2" color={COLOR.TEXTO} noWrap title={concepto.descripcion} sx={{ minWidth: 0 }}>
                                    {concepto.descripcion || `Concepto ${indice + 1}`}
                                </Typography>
                                <TextField
                                    select size="small" label="Reparación" sx={{ width: 260, flexShrink: 0 }} disabled={disabled}
                                    value={destinoDeConcepto(orden, concepto)}
                                    onChange={(e) => {
                                        const destino = e.target.value;
                                        onCambiar((previa) => ({ ...previa, asignacion: { ...previa.asignacion, [concepto.id]: destino } }));
                                    }}
                                >
                                    {orden.reparaciones.map((r, i) => (
                                        <MenuItem key={r.clave} value={r.clave}>{i + 1}. {r.texto || 'Sin descripción'}</MenuItem>
                                    ))}
                                    <MenuItem value={FUERA_DE_ORDEN}>No va en la orden</MenuItem>
                                </TextField>
                            </Stack>
                        ))}
                    </Stack>
                    <Stack direction="row" justifyContent="space-between" alignItems="baseline" sx={{ mt: 2 }}>
                        <Typography variant="body2" color={COLOR.APAGADO}>Total de la orden ({esMXN ? 'MXN' : 'USD'})</Typography>
                        <Typography fontWeight={650} color={COLOR.TINTA}>{dinero(totalDeOrden(orden, conceptos))}</Typography>
                    </Stack>
                </>
            )}
        </Paper>
    );
};
