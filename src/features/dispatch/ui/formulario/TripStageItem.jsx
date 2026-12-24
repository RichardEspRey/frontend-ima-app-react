import { Box, Collapse, Typography, Paper, Stack, IconButton, Chip, Button } from '../../../../shared/ui/piezas';
import { Delete as DeleteIcon, AddCircleOutline as AddCircleOutlineIcon } from '../../../../shared/ui/iconos';

import { EtapaVacia, RutaDeEtapa } from '../../../../entities/trip';
import EtapaConCarga from './EtapaConCarga';
import { COLOR } from '../../../../shared/ui/tokens';
import { BotonPlegar, usePlegable } from '../../../../shared/ui';

/**
 * Una etapa del formulario, con su encabezado: vacía o con carga.
 *
 * @param {object} props Lo que necesita la etapa; se pasa completo a la que se dibuje.
 * @param {object} props.etapa La etapa.
 * @param {number} props.index Su posición.
 * @param {object} props.variante Tipo de viaje.
 * @param {object} [props.errores] El mensaje de cada campo.
 * @returns {object} La etapa renderizada.
 */
const TripStageItem = (props) => {
    const { etapa, variante, index, removeStage, addStop, errores } = props;
    const isEmpty = etapa.stageType === 'emptyMileage';
    const { abierta, alternar, abrir } = usePlegable(errores);

    const fondo = variante.esCruce ? COLOR.AVISO_FONDO : COLOR.INFO_FONDO;
    const solido = variante.esCruce ? COLOR.AVISO_SOLIDO : COLOR.INFO_SOLIDO;

    return (
        <Paper elevation={0} sx={{ overflow: 'hidden', border: `1px solid ${COLOR.BORDE}` }}>
            
            <Box sx={{ bgcolor: isEmpty ? COLOR.RELLENO : fondo, px: 2, py: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0 }}>
                    <BotonPlegar abierta={abierta} onClick={alternar} que={`la etapa ${index + 1}`} />
                    <Chip label={`#${index + 1}`} size="small" sx={{ bgcolor: isEmpty ? COLOR.APAGADO : solido, color: 'white', fontWeight: 650 }} />
                    <Typography variant="subtitle1" fontWeight={600}>{isEmpty ? 'Etapa vacía' : variante.textos.etapa}</Typography>
                    {!abierta && <RutaDeEtapa etapa={etapa} />}
                </Stack>
                <Box sx={{ flexShrink: 0 }}>
                    {!isEmpty && <Button size="small" startIcon={<AddCircleOutlineIcon />} onClick={() => { abrir(); addStop(index); }} sx={{ mr: 1 }}>Parada</Button>}
                    <IconButton aria-label="Eliminar" size="small" color="error" onClick={() => removeStage(index)}>
                        <DeleteIcon />
                    </IconButton>
                </Box>
            </Box>

            <Collapse in={abierta}>
            <Box sx={{ p: 3 }}>
                {isEmpty ? (
                    <EtapaVacia {...props} />
                ) : (
                    <EtapaConCarga {...props} />
                )}
            </Box>
            </Collapse>
        </Paper>
    );
};

export default TripStageItem;
