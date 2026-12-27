import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '../../../shared/ui/piezas';
import { useSesion } from '../../../shared/auth';
import { mensajeDeError } from '../../../shared/api';
import { notify } from '../../../shared/ui';
import { COLOR } from '../../../shared/ui/tokens';
import { esGastoMXN } from '../../../entities/expense';
import { conceptosDeGasto, faltanteDeOrden, ordenVacia } from '../../../entities/service-order';
import { useCrearOrdenDeGasto } from '../model/useCrearOrdenDeGasto';
import { DARK_BTN_SX, GHOST_BTN_SX } from '../estilos';
import { OrdenDesdeGasto } from './OrdenDesdeGasto';
import { usePalomita } from '../../../shared/ui/usePalomita';

/**
 * Levanta la orden de servicio de un gasto que ya estaba capturado.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.gasto El gasto de la lista.
 * @param {Array.<number>} [props.ordenes] Las órdenes que ya tiene.
 * @param {Function} props.onClose Cierra sin guardar.
 * @returns {object} El diálogo renderizado.
 */
export const CrearOrdenDeGastoDialog = ({ gasto, ordenes = [], onClose }) => {
    const { usuario } = useSesion();
    const crearOrden = useCrearOrdenDeGasto();
    const [confirmando, confirmar] = usePalomita();
    const guardando = crearOrden.isPending || confirmando;
    const [orden, setOrden] = useState(() => ordenVacia(gasto.fecha_gasto));
    const [error, setError] = useState(null);
    const aviso = useRef(null);

    useEffect(() => {
        if (error) aviso.current?.scrollIntoView({ block: 'nearest' });
    }, [error]);

    const conceptos = useMemo(() => conceptosDeGasto(gasto), [gasto]);

    const guardar = async () => {
        const falta = faltanteDeOrden(orden, conceptos);
        if (falta) { setError(falta); return; }
        setError(null);
        try {
            const { id_orden: idOrden } = await crearOrden.mutateAsync({ orden, conceptos, idGasto: gasto.id_gasto, usuarioId: usuario?.id });
            await confirmar();
            notify.discreto(`Orden #${idOrden} creada`, 'success');
            onClose();
        } catch (err) {
            setError(mensajeDeError(err));
        }
    };

    return (
        <Dialog open onClose={(_evento, motivo) => { if (!guardando && motivo !== 'backdropClick') onClose(); }} maxWidth="md" fullWidth>
            <DialogTitle>
                <Typography variant="h6" fontWeight={650} color={COLOR.TINTA}>Orden de servicio del gasto #{gasto.id_gasto}</Typography>
                <Typography variant="body2" color={COLOR.APAGADO}>El gasto no se modifica ni se vuelve a capturar.</Typography>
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
