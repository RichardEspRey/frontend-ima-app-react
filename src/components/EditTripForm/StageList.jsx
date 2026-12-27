import { useEffect, useState } from 'react';
import { Typography, Stack, Button } from '@/components/ui/piezas';
import StageCard from '../trip-form/StageCard'; 
import { Add as AddIcon } from '../ui/iconos';
import { avisarFallo } from '../../utils/avisarFallo';
import { ListaViva } from '@/components/ui/listaViva';

const StageList = ({
    etapas, handleStageChange, eliminarEtapa, agregarParadaEnRuta, eliminarParadaEnRuta,
    handleStopChange, abrirModal, isFormDisabled, options, creators, loadingStates, apiHost, agregarNuevaEtapa, handleOpenInvoiceModal, errores
}) => {
    const [origenes, setOrigenes] = useState([]);

    useEffect(() => {
        const fd = new FormData();
        fd.append('op', 'get_origenes');
        fetch(`${apiHost}/new_tripsv2.php`, { method: 'POST', body: fd })
            .then((res) => res.json())
            .then((data) => { if (data.status === 'success') setOrigenes(data.data); })
            .catch((err) => avisarFallo('No se pudieron cargar los orígenes', err));
    }, [apiHost]);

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
                        origenes={origenes}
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