import { Typography, Stack, Button } from '../../../shared/ui/piezas';
import { Add as AddIcon } from '../../../shared/ui/iconos';
import StageCard from './StageCard';
import { ListaViva } from '../../../shared/ui/ListaViva';

/**
 * Las etapas de un viaje en edición.
 *
 * @param {object} props Propiedades del componente.
 * @param {Array} props.etapas Las etapas.
 * @param {Function} props.handleStageChange Cambia un campo de la etapa.
 * @param {Function} props.eliminarEtapa Quita la etapa.
 * @param {Function} props.agregarParadaEnRuta Agrega una parada.
 * @param {Function} props.eliminarParadaEnRuta Quita una parada.
 * @param {Function} props.handleStopChange Cambia una parada.
 * @param {Function} props.abrirModal Abre la ventana de archivo.
 * @param {boolean} props.isFormDisabled Si no se puede editar.
 * @param {object} props.options Listas para elegir.
 * @param {object} props.creators Funciones para dar de alta opciones.
 * @param {object} props.loadingStates Qué listas están cargando.
 * @param {string} props.apiHost Dirección base de los archivos.
 * @param {Function} props.agregarNuevaEtapa Agrega una etapa.
 * @param {Function} props.handleOpenInvoiceModal Abre el invoice de la etapa.
 * @param {Array.<object>} [props.errores] Los mensajes de cada etapa, en su orden.
 * @returns {object} El componente renderizado.
 */
const StageList = ({
    etapas, handleStageChange, eliminarEtapa, agregarParadaEnRuta, eliminarParadaEnRuta,
    handleStopChange, abrirModal, isFormDisabled, options, creators, loadingStates, apiHost, agregarNuevaEtapa, handleOpenInvoiceModal, errores
}) => {
    return (
        <>
            <Typography variant="h6" sx={{ mb: 2, mt: 4, fontWeight: 600 }}>Itinerario (etapas)</Typography>

            <ListaViva>
                {etapas.map((etapa, idx) => (
                    <StageCard
                        key={etapa.trip_stage_id || `new-stage-${idx}`}
                        etapa={etapa}
                        index={idx}
                        errores={errores?.[idx]}
                        handleStageChange={handleStageChange}
                        eliminarEtapa={eliminarEtapa}
                        agregarParadaEnRuta={agregarParadaEnRuta}
                        eliminarParadaEnRuta={eliminarParadaEnRuta}
                        handleStopChange={handleStopChange}
                        abrirModal={abrirModal}
                        isFormDisabled={isFormDisabled}
                        options={options}
                        creators={creators}
                        loadingStates={loadingStates}
                        apiHost={apiHost}
                        handleOpenInvoiceModal={handleOpenInvoiceModal}
                    />
                ))}
            </ListaViva>

            <Stack direction="row" spacing={2} justifyContent="center" sx={{ mt: 4 }}>
                <Button variant="outlined" startIcon={<AddIcon />} onClick={() => agregarNuevaEtapa('borderCrossing')}>Cruce fronterizo</Button>
                <Button variant="outlined" startIcon={<AddIcon />} onClick={() => agregarNuevaEtapa('normalTrip')}>Viaje normal</Button>
                <Button variant="outlined" startIcon={<AddIcon />} onClick={() => agregarNuevaEtapa('emptyMileage')}>Etapa vacía</Button>
            </Stack>
        </>
    );
};

export default StageList;