import { useState } from 'react';
import {
    Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField,
    ToggleButton, ToggleButtonGroup, Typography
} from '@/components/ui/piezas';
import Swal from '@/components/ui/dialogo';
import { Add as AddIcon } from '../ui/iconos';

import useFetchActiveTrucks from '../../hooks/Edit_Trips_complete/useFetchActiveTrucks';
import useFetchActiveTrailers from '../../hooks/Edit_Trips_complete/useFetchActiveTrailers';
import { UNIDAD } from '../../services/mantenimiento';
import ConstructorOrden from './ConstructorOrden';
import { DARK_BTN_SX, DIALOG_PAPER_SX, SECTION_LABEL_SX } from '../../styles/estilosTabla';

const ElegirUnidad = ({ onCancelar, onElegir }) => {
    const { activeTrucks } = useFetchActiveTrucks();
    const { activeTrailers } = useFetchActiveTrailers();
    const [lado, setLado] = useState(UNIDAD.CAMION);
    const [unidadId, setUnidadId] = useState('');

    const opciones = (lado === UNIDAD.CAJA
        ? (activeTrailers || []).map(caja => ({ valor: caja.caja_id, etiqueta: caja.no_caja }))
        : (activeTrucks || []).map(camion => ({ valor: camion.truck_id, etiqueta: camion.unidad })))
        .sort((a, b) => String(a.etiqueta).localeCompare(String(b.etiqueta), 'es', { numeric: true }));

    const continuar = () => {
        const elegida = opciones.find(opcion => String(opcion.valor) === String(unidadId));
        onElegir({ manual: true, lado, unidadId, etiquetaUnidad: elegida?.etiqueta });
    };

    return (
        <Dialog open onClose={onCancelar} maxWidth="xs" fullWidth PaperProps={{ sx: DIALOG_PAPER_SX }}>
            <DialogTitle sx={{ pb: 1 }}>
                <Typography variant="overline" sx={SECTION_LABEL_SX}>Mantenimiento</Typography>
                <Typography variant="h6" fontWeight={650} color="var(--fg)" sx={{ mt: 0.25 }}>
                    Nueva orden de servicio
                </Typography>
                <Typography variant="body2" color="var(--fg-subtle)" sx={{ mt: 0.5 }}>
                    Elige la unidad que recibirá el servicio.
                </Typography>
            </DialogTitle>

            <DialogContent dividers>
                <Stack spacing={2.5} sx={{ mt: 1 }}>
                    <ToggleButtonGroup
                        exclusive fullWidth size="small" value={lado}
                        onChange={(_evento, valor) => { if (valor) { setLado(valor); setUnidadId(''); } }}
                    >
                        <ToggleButton value={UNIDAD.CAMION} sx={{ textTransform: 'none' }}>Camión</ToggleButton>
                        <ToggleButton value={UNIDAD.CAJA} sx={{ textTransform: 'none' }}>Caja</ToggleButton>
                    </ToggleButtonGroup>

                    <TextField
                        select size="small" label={lado === UNIDAD.CAJA ? 'Caja' : 'Camión'}
                        value={unidadId}
                        onChange={(evento) => setUnidadId(evento.target.value)}
                    >
                        {opciones.map(opcion => (
                            <MenuItem key={opcion.valor} value={opcion.valor}>{opcion.etiqueta}</MenuItem>
                        ))}
                    </TextField>
                </Stack>
            </DialogContent>

            <DialogActions sx={{ px: 3, py: 2 }}>
                <Button onClick={onCancelar} color="inherit">Cancelar</Button>
                <Button variant="contained" onClick={continuar} disabled={!unidadId}>Continuar</Button>
            </DialogActions>
        </Dialog>
    );
};

const NuevaOrdenManual = ({ onCreada }) => {
    const [eligiendo, setEligiendo] = useState(false);
    const [apertura, setApertura] = useState(null);

    return (
        <>
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setEligiendo(true)} sx={DARK_BTN_SX}>
                Nueva orden de servicio
            </Button>

            {eligiendo && (
                <ElegirUnidad
                    onCancelar={() => setEligiendo(false)}
                    onElegir={(elegida) => { setEligiendo(false); setApertura(elegida); }}
                />
            )}

            {apertura && (
                <ConstructorOrden
                    apertura={apertura}
                    onCerrar={() => setApertura(null)}
                    onCreada={(idOrden, gastos) => {
                        setApertura(null);
                        onCreada?.(idOrden);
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
        </>
    );
};

export default NuevaOrdenManual;
