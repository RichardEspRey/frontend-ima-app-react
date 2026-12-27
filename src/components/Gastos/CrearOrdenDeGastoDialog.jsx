import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@/components/ui/piezas';
import Swal from '@/components/ui/dialogo';
import OrdenDesdeGasto from './OrdenDesdeGasto';
import { useAuthStore } from '../../store/useAuthStore';
import { crearOrdenDeGasto } from '../../services/mantenimiento';
import { conceptosDeGasto, faltanteDeOrden, ordenVacia } from '../../utils/ordenDesdeGasto';
import { esGastoMXN } from '../../utils/gastosValores';
import { mensajeDeError } from '../../utils/errores';
import { DARK_BTN_SX, GHOST_BTN_SX } from '../../screens/Gastos/estilosGastos';
import { palomear } from '@/components/ui/animar';

const CrearOrdenDeGastoDialog = ({ gasto, ordenes = [], onClose, onCreada }) => {
    const { user } = useAuthStore();
    const [orden, setOrden] = useState(() => ordenVacia(gasto.fecha_gasto));
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState(null);
    const aviso = useRef(null);

    useEffect(() => {
        if (error) aviso.current?.scrollIntoView({ block: 'nearest' });
    }, [error]);

    const conceptos = useMemo(() => conceptosDeGasto(gasto), [gasto]);

    const guardar = async () => {
        const falta = faltanteDeOrden(orden, conceptos);
        if (falta) { setError(falta); return; }
        setGuardando(true);
        setError(null);
        try {
            const { id_orden: idOrden } = await crearOrdenDeGasto({ orden, conceptos, idGasto: gasto.id_gasto, usuarioId: user?.id });
            await palomear();
            Swal.fire({ toast: true, position: 'bottom-end', icon: 'success', title: `Orden #${idOrden} creada`, showConfirmButton: false, timer: 2500 });
            onCreada();
        } catch (err) {
            setError(mensajeDeError(err));
        } finally {
            setGuardando(false);
        }
    };

    return (
        <Dialog open onClose={(_evento, motivo) => { if (!guardando && motivo !== 'backdropClick') onClose(); }} maxWidth="md" fullWidth>
            <DialogTitle>
                <Typography variant="h6" fontWeight={650} color="var(--fg)">Orden de servicio del gasto #{gasto.id_gasto}</Typography>
                <Typography variant="body2" color="var(--fg-subtle)">El gasto no se modifica ni se vuelve a capturar.</Typography>
            </DialogTitle>
            <DialogContent dividers>
                {ordenes.length > 0 && (
                    <Alert severity="warning" sx={{ mb: 2 }}>
                        Este gasto ya tiene {ordenes.length === 1 ? 'la orden' : 'las órdenes'} {ordenes.map((id) => `#${id}`).join(', ')}.
                        Marca «No va en la orden» en los conceptos que ya estén ahí.
                    </Alert>
                )}
                {error && <Box ref={aviso}><Alert severity="error" sx={{ mb: 2 }}>{error}</Alert></Box>}
                <OrdenDesdeGasto
                    orden={orden} onCambiar={setOrden} conceptos={conceptos}
                    esMXN={esGastoMXN(gasto)} puedeSeguir disabled={guardando}
                />
            </DialogContent>
            <DialogActions sx={{ px: 3, py: 2 }}>
                <Button variant="outlined" onClick={onClose} disabled={guardando} sx={GHOST_BTN_SX}>Cancelar</Button>
                <Button variant="contained" onClick={guardar} loading={guardando} sx={DARK_BTN_SX}>
                    Crear orden
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default CrearOrdenDeGastoDialog;
