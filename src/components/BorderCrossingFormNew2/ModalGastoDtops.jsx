import React, { useMemo, useState } from 'react';
import {
    Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent,
    DialogTitle, Divider, Stack, TextField, Typography
} from '@/components/ui/piezas';
import { ReceiptLongOutlined as ReceiptLongOutlinedIcon } from '../ui/iconos';
import { format } from 'date-fns';
import Swal from '@/components/ui/dialogo';

import useFetchExpenseTypes from '../../hooks/expense_hooks/useFetchExpenseTypes';
import useFetchCategories from '../../hooks/expense_hooks/useFetchCategories';
import useFetchSubcategories from '../../hooks/expense_hooks/useFetchSubcategories';
import { useAuthStore } from '../../store/useAuthStore';
import { MONTOS_DTOPS, formatearMontoDtops, montoDtopsValido, resolverClasificacionDtops } from '../../utils/gastoDtops';
import { crearGastoDtops } from '../../services/gastoDtops';
import { nuevaClaveEnvio } from '../../utils/claveEnvio';
import { mensajeDeError } from '../../utils/errores';
import { problemaDeFechas } from '../../utils/fechas';

const ResumenFila = ({ etiqueta, valor }) => (
    <Stack direction="row" justifyContent="space-between" spacing={2}>
        <Typography variant="body2" color="text.secondary">{etiqueta}</Typography>
        <Typography variant="body2" fontWeight={600} color="text.primary" noWrap sx={{ maxWidth: 260 }}>
            {valor || '—'}
        </Typography>
    </Stack>
);

const ModalGastoDtops = ({ open, onClose, archivo, tripNumber, yaExistia = false }) => {
    const { user } = useAuthStore();

    const { expenseTypes, loading: cargandoTipos } = useFetchExpenseTypes();
    const { maintenanceCategories, loading: cargandoCategorias } = useFetchCategories();
    const { subcategories, loading: cargandoSubcategorias } = useFetchSubcategories();

    const [montoPredeterminado, setMontoPredeterminado] = useState(MONTOS_DTOPS[0]);
    const [montoManual, setMontoManual] = useState('');
    const [fecha, setFecha] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [guardando, setGuardando] = useState(false);
    const [claveEnvio] = useState(nuevaClaveEnvio);

    const cargandoCatalogos = cargandoTipos || cargandoCategorias || cargandoSubcategorias;

    const clasificacion = useMemo(
        () => (cargandoCatalogos ? null : resolverClasificacionDtops(expenseTypes, maintenanceCategories, subcategories)),
        [cargandoCatalogos, expenseTypes, maintenanceCategories, subcategories]
    );

    const monto = montoPredeterminado === null ? montoManual : montoPredeterminado;
    const montoValido = montoDtopsValido(monto);
    const puedeGuardar = montoValido && !!tripNumber && !!clasificacion && !guardando;

    const guardar = async () => {
        const problema = problemaDeFechas([{ etiqueta: 'fecha de pago', fecha }]);
        if (problema) return Swal.fire(problema.titulo, problema.texto, 'warning');
        setGuardando(true);
        try {
            await crearGastoDtops({
                monto,
                fecha,
                tripNumber,
                archivo,
                usuarioId: user?.id,
                clasificacion,
                claveEnvio,
            });
            Swal.fire({
                toast: true, position: 'bottom-end', icon: 'success',
                title: `Gasto del DTOPS registrado (${formatearMontoDtops(monto)})`,
                showConfirmButton: false, timer: 2500
            });
            onClose();
        } catch (err) {
            Swal.fire('No se pudo completar la operación', mensajeDeError(err), 'error');
        } finally {
            setGuardando(false);
        }
    };

    return (
        <Dialog open={open} onClose={guardando ? undefined : onClose} maxWidth="sm" fullWidth>
            <DialogTitle>
                <Stack direction="row" spacing={1.5} alignItems="center">
                    <ReceiptLongOutlinedIcon color="primary" />
                    <Box>
                        <Typography variant="h6" fontWeight={650}>Gasto del DTOPS</Typography>
                        <Typography variant="body2" color="text.secondary">
                            Se registra en el Administrador de gastos con este documento como ticket.
                        </Typography>
                    </Box>
                </Stack>
            </DialogTitle>

            <DialogContent dividers>
                <Stack spacing={2.5}>
                    {yaExistia && (
                        <Alert severity="warning">
                            Esta etapa ya tiene un DTOPS. Si continúas, se registrará un gasto adicional.
                        </Alert>
                    )}

                    {!cargandoCatalogos && !clasificacion && (
                        <Alert severity="error">
                            No se encontró la subcategoría «Dtops» en el catálogo de gastos. Revisa el catálogo o registra el gasto en el Administrador de gastos.
                        </Alert>
                    )}

                    {!tripNumber && (
                        <Alert severity="error">
                            El viaje no tiene número asignado y se requiere para la descripción del gasto.
                        </Alert>
                    )}

                    <Box>
                        <Typography variant="subtitle2" fontWeight={600} gutterBottom>Monto (USD)</Typography>
                        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                            {MONTOS_DTOPS.map(valor => (
                                <Button
                                    key={valor}
                                    variant={montoPredeterminado === valor ? 'contained' : 'outlined'}
                                    onClick={() => setMontoPredeterminado(valor)}
                                    sx={{ fontWeight: 600, minWidth: 110 }}
                                >
                                    ${valor.toFixed(2)}
                                </Button>
                            ))}
                            <Button
                                variant={montoPredeterminado === null ? 'contained' : 'outlined'}
                                color="secondary"
                                onClick={() => setMontoPredeterminado(null)}
                                sx={{ fontWeight: 600, minWidth: 110 }}
                            >
                                Otro monto
                            </Button>
                        </Stack>

                        {montoPredeterminado === null && (
                            <TextField
                                type="number"
                                size="small"
                                fullWidth
                                autoFocus
                                label="Monto manual"
                                value={montoManual}
                                onChange={e => setMontoManual(e.target.value)}
                                error={montoManual !== '' && !montoValido}
                                helperText={montoManual !== '' && !montoValido ? 'Ingresa un número mayor a 0' : ' '}
                                inputProps={{ min: 0, step: '0.01' }}
                                sx={{ mt: 2 }}
                            />
                        )}
                    </Box>

                    <TextField
                        type="date"
                        size="small"
                        fullWidth
                        label="Payment date"
                        InputLabelProps={{ shrink: true }}
                        value={fecha}
                        onChange={e => setFecha(e.target.value)}
                    />

                    <Divider />

                    <Stack spacing={1}>
                        <Typography variant="subtitle2" fontWeight={600}>Se guarda así</Typography>
                        <ResumenFila etiqueta="País" valor="Estados Unidos" />
                        <ResumenFila etiqueta="Moneda" valor="USD" />
                        <ResumenFila etiqueta="Descripción" valor={tripNumber} />
                        <ResumenFila etiqueta="Cantidad" valor="1" />
                        <ResumenFila etiqueta="Precio unitario" valor={formatearMontoDtops(monto)} />
                        <ResumenFila etiqueta="Ticket" valor={archivo?.name} />
                        <ResumenFila etiqueta="Creador" valor={user?.name} />
                    </Stack>
                </Stack>
            </DialogContent>

            <DialogActions sx={{ px: 3, py: 2 }}>
                <Button onClick={onClose} disabled={guardando} color="inherit">Omitir</Button>
                <Button
                    variant="contained"
                    onClick={guardar}
                    disabled={!puedeGuardar}
                    startIcon={guardando ? <CircularProgress size={18} color="inherit" /> : null}
                >
                    {guardando ? 'Registrando…' : 'Registrar gasto'}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default ModalGastoDtops;
