import { useEffect, useRef, useState } from 'react';
import { Box, Typography, Stack, Button, Paper } from '../../../../shared/ui/piezas';
import { AddCircleOutline as AddCircleOutlineIcon, Save as SaveIcon } from '../../../../shared/ui/iconos';

import { crearViaje, erroresDeViaje, initialNormalTripDocs, nombreDocumento, useOrigenes } from '../../../../entities/trip';

import TripResources from './TripResources';
import TripStageItem from './TripStageItem';
import ModalArchivo from '../../../../shared/ui/ModalArchivo'; 

import { crearCompania, useCompanias } from '../../../../entities/company';
import { useConductoresActivos } from '../../../../entities/driver';
import { ModalCajaExterna, crearCajaExterna, useCajasActivas, useCajasExternasActivas } from '../../../../entities/trailer';
import { useCamionesActivos } from '../../../../entities/truck';
import { crearBodega, useBodegas } from '../../../../entities/warehouse';
import { COLOR } from '../../../../shared/ui/tokens';
import { AvisoFaltan, notify } from '../../../../shared/ui';
import { useRevision } from '../../../../shared/lib/useRevision';
import { nuevaClaveEnvio } from '../../../../shared/lib/claveEnvio';
import { mensajeDeError } from '../../../../shared/api'
import { ListaViva } from '../../../../shared/ui/ListaViva';
import { useLlaves } from '../../../../shared/ui/useLlaves';

const VACIO = []

const initialEtapaStateBase = {
    stage_number: 1, company_id: null, origin: '', zip_code_origin: '', loading_date: new Date(),
    warehouse_origin_id: null, destination: '', zip_code_destination: '', delivery_date: new Date(),
    warehouse_destination_id: null, travel_direction: '', ci_number: '', invoice_number: '',
    rate_tarifa: '', millas_pcmiller: '', millas_pcmiller_practicas: '', comments: '',
    documentos: { ...initialNormalTripDocs }, time_of_delivery: '', 
    date_of_departure: new Date(), stops_in_transit: []
};

/**
 * El formulario de un viaje: recursos, etapas, documentos y paradas.
 *
 * Es el mismo para el cruce y para los viajes normales de los dos países; en qué
 * cambia cada uno lo dice `variante`. Sirve para el alta, con su propio estado, y
 * para editar, cuando quien lo usa le pasa las etapas y los datos.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.variante Un valor de `VARIANTES_FORMULARIO`.
 * @param {string} [props.teamId] Equipo del viaje.
 * @param {string} props.tripNumber Número del viaje.
 * @param {string} props.countryCode País base.
 * @param {(string|number)} props.tripYear Año del viaje.
 * @param {boolean} props.isTransnational Si es transnacional.
 * @param {boolean} props.isContinuation Si continúa un cruce.
 * @param {string} [props.transnationalNumber] Cruce que continúa.
 * @param {(string|number)} [props.movementNumber] Movimiento dentro del cruce.
 * @param {string} [props.origenId] Origen del viaje.
 * @param {Function} [props.onSuccess] Se llama al dar de alta el viaje.
 * @param {Array} [props.etapas] Etapas, al editar.
 * @param {Function} [props.setEtapas] Cambia las etapas, al editar.
 * @param {object} [props.formData] Datos del viaje, al editar.
 * @param {Function} [props.setFormData] Cambia los datos, al editar.
 * @param {Function} [props.onSaveOverride] Guarda en lugar del alta, al editar.
 * @param {boolean} [props.guardando] Si quien lo usa está guardando.
 * @param {object} [props.initialFormDataOverrides] Datos precargados del alta.
 * @param {object} [props.initialStageOverrides] Primera etapa precargada del alta.
 * @param {Function} [props.onDocumentoSubido] Recibe cada documento de etapa elegido.
 * @returns {object} El formulario renderizado.
 */
export function FormularioViaje({ variante, teamId, tripNumber, countryCode, tripYear, isTransnational, isContinuation, transnationalNumber, movementNumber, origenId, onSuccess, etapas: etapasProp, setEtapas: setEtapasProp, formData: formDataProp, setFormData: setFormDataProp, onSaveOverride, guardando = false, initialFormDataOverrides, initialStageOverrides, onDocumentoSubido }) {

    const { data: activeDrivers = VACIO, isLoading: loadingDrivers, error: errorDrivers } = useConductoresActivos();
    const { data: activeTrucks = VACIO, isLoading: loadingTrucks, error: errorTrucks } = useCamionesActivos();
    const { data: activeTrailers = VACIO, isLoading: loadingCajas, error: errorCajas } = useCajasActivas();
    const { data: activeExternalTrailers = VACIO, isLoading: loadingCajasExternas, error: errorCajasExternas, refetch: refetchExternalTrailers } = useCajasExternasActivas();
    const { data: activeCompanies = VACIO, isLoading: loadingCompanies } = useCompanias();
    const { data: activeWarehouses = VACIO, isLoading: loadingWarehouses } = useBodegas();

    const [etapasLocal, setEtapasLocal] = useState([{ ...initialEtapaStateBase, stageType: variante.tipoEtapa, ...(initialStageOverrides || {}) }]);
    const etapas = etapasProp ?? etapasLocal;
    const setEtapas = setEtapasProp ?? setEtapasLocal;
    const [loadingSave, setLoadingSave] = useState(false);
    const claveEnvio = useRef(nuevaClaveEnvio());
    const enviando = loadingSave || guardando;
    const [tripMode, setTripMode] = useState(() => formDataProp?.driver_id_second ? 'team' : 'individual');
    
    const [modalAbierto, setModalAbierto] = useState(false);
    const [modalTarget, setModalTarget] = useState({ stageIndex: null, docType: null, stopIndex: null });
    const [mostrarFechaVencimientoModal, setMostrarFechaVencimientoModal] = useState(false);
    const [IsModalCajaExternaOpen, setIsModalCajaExternaOpen] = useState(false);

    const [isCreatingCompany, setIsCreatingCompany] = useState(false);
    const [isCreatingWarehouse, setIsCreatingWarehouse] = useState(false);
    const [trailerType, setTrailerType] = useState(() => formDataProp?.caja_externa_id ? 'externa' : 'interna');
    const [companyOptions, setCompanyOptions] = useState([]);
    const [warehouseOptions, setWarehouseOptions] = useState([]);

    const { data: origenes = VACIO } = useOrigenes();

    const [formDataLocal, setFormDataLocal] = useState({
        trip_number: tripNumber || '', driver_id: '', driver_id_second: '', truck_id: '', caja_id: '', caja_externa_id: '',
        ...(initialFormDataOverrides || {})
    });
    const formData = formDataProp ?? formDataLocal;
    const setFormData = setFormDataProp ?? setFormDataLocal;

    const setForm = (name, value) => setFormData(prevData => ({ ...prevData, [name]: value }));

    useEffect(() => { if (activeCompanies) setCompanyOptions(activeCompanies.map(c => ({ value: c.company_id, label: c.nombre_compania }))); }, [activeCompanies]);
    useEffect(() => { if (activeWarehouses) setWarehouseOptions(activeWarehouses.map(w => ({ value: w.warehouse_id, label: w.nombre_almacen }))); }, [activeWarehouses]);
    useEffect(() => { setForm('trip_number', tripNumber || ''); }, [tripNumber]);

    const addStage = (type) => setEtapas(p => [...p, { ...initialEtapaStateBase, stage_number: p.length + 1, stageType: type }]);
    const llaves = useLlaves(etapas.length);
    const removeStage = (i) => {
        if (etapas.length === 1) return notify.aviso("Agrega al menos una etapa");
        llaves.quitar(i);
        setEtapas(p => p.filter((_, index) => index !== i).map((e, index) => ({ ...e, stage_number: index + 1 })));
    };
    const updateStage = (i, f, v) => setEtapas(p => { const c = [...p]; c[i] = { ...c[i], [f]: v }; return c; });
    const handleEtapaChange = (index, field, value) => setEtapas(p => { const c = [...p]; c[index] = { ...c[index], [field]: value }; return c; });

    const addStop = (i) => setEtapas(p => { const c = [...p]; c[i].stops_in_transit = [...(c[i].stops_in_transit || []), { location: '', time_of_delivery: '', bl_firmado_doc: null }]; return c; });
    const removeStop = (i, si) => setEtapas(p => { const c = [...p]; c[i].stops_in_transit = c[i].stops_in_transit.filter((_, index) => index !== si); return c; });
    const updateStop = (i, si, f, v) => setEtapas(p => { const c = [...p]; c[i].stops_in_transit[si][f] = v; return c; });

    const openDocModal = (si, dt, spi = null) => { setModalTarget({ stageIndex: si, docType: dt, stopIndex: spi }); setMostrarFechaVencimientoModal(false); setModalAbierto(true); };
    const getDocValue = () => {
        const { stageIndex, docType, stopIndex } = modalTarget;
        if (stageIndex === null) return null;
        return stopIndex !== null ? etapas[stageIndex].stops_in_transit[stopIndex]?.[docType] : etapas[stageIndex].documentos?.[docType];
    };
    
    const handleGuardarDocumentoEtapa = (data) => {
        const { stageIndex, docType, stopIndex } = modalTarget;
        if (stageIndex === null || !docType) return;

        const anterior = etapas[stageIndex]?.documentos?.[docType];

        setEtapas(prev => {
            const up = [...prev];
            
            if (stopIndex !== null && stopIndex !== undefined) {
                const stops = [...(up[stageIndex].stops_in_transit || [])];
                stops[stopIndex] = { 
                    ...stops[stopIndex], 
                    [docType]: { ...(stops[stopIndex][docType] || {}), ...data } 
                };
                up[stageIndex] = { ...up[stageIndex], stops_in_transit: stops };
            } 
            else {
                up[stageIndex] = { 
                    ...up[stageIndex], 
                    documentos: { 
                        ...up[stageIndex].documentos, 
                        [docType]: { ...up[stageIndex].documentos[docType], ...data } 
                    } 
                };
            }
            return up;
        });

        setModalAbierto(false); 
        setModalTarget({ stageIndex: null, docType: null, stopIndex: null });

        onDocumentoSubido?.({
            tipoDocumento: docType,
            indiceParada: stopIndex,
            archivo: data?.file,
            pais: countryCode,
            viaje: formData.trip_number,
            anterior,
        });
    };

    const handleCreateCompany = async (inputValue, stageIndex) => {
        setIsCreatingCompany(true);
        try {
            const compania = await crearCompania(inputValue);
            const newOption = { value: compania.company_id, label: compania.nombre_compania };
            setCompanyOptions(p => [...p, newOption]); handleEtapaChange(stageIndex, 'company_id', newOption.value);
            notify.exito('Compañía creada');
        } catch { notify.error('No se pudo crear la compañía'); } finally { setIsCreatingCompany(false); }
    };

    const handleCreateWarehouse = async (inputValue, stageIndex, fieldKey) => {
        setIsCreatingWarehouse(true);
        try {
            const bodega = await crearBodega(inputValue);
            const newOption = { value: bodega.warehouse_id, label: bodega.nombre_almacen };
            setWarehouseOptions(p => [...p, newOption]); handleEtapaChange(stageIndex, fieldKey, newOption.value);
            notify.exito('Bodega creada');
        } catch { notify.error('No se pudo crear la bodega'); } finally { setIsCreatingWarehouse(false); }
    };

    const handleSaveExternalCaja = async (cajaData) => {
        try {
            const caja = await crearCajaExterna(cajaData);
            notify.exito('Caja externa registrada.');
            setForm('caja_externa_id', caja.caja_externa_id); setForm('caja_id', '');
            refetchExternalTrailers(); setIsModalCajaExternaOpen(false);
        } catch (e) { notify.error(mensajeDeError(e)); }
    };

    const handleTripModeChange = (mode) => { setTripMode(mode); if (mode === 'individual') setForm('driver_id_second', ''); };
    const handleTrailerTypeChange = (type) => { setTrailerType(type); if (type === 'interna') setForm('caja_externa_id', ''); else setForm('caja_id', ''); };

    const exige = onSaveOverride ? {} : { carga: true, rutaEnVacio: Boolean(variante.exigeRutaEnVacio) };
    const { contenedor, errores, faltan, hayErrores } = useRevision(erroresDeViaje({ datos: formData, etapas }, exige));

    const handleSubmit = async (e) => {
        e?.preventDefault();
        if (hayErrores()) return;
        if (onSaveOverride) { onSaveOverride(); return; }

        notify.cargando();
        setLoadingSave(true);

        try {
            const { ya_existia: yaExistia } = await crearViaje({
                equipoId: teamId,
                datos: formData,
                cajaExterna: trailerType === 'externa',
                pais: countryCode,
                anio: tripYear,
                transnacional: isTransnational,
                continuacion: isContinuation,
                cruce: transnationalNumber,
                movimiento: movementNumber,
                origenId,
                etapas,
                claveEnvio: claveEnvio.current,
            }, { alSubir: notify.subida });
            claveEnvio.current = nuevaClaveEnvio();
            notify.exito(yaExistia ? 'El viaje ya estaba guardado; no se duplicó' : 'Viaje guardado');
            onSuccess?.();
        } catch (err) { notify.error(mensajeDeError(err)); } finally { setLoadingSave(false); }
    };

    return (
        <Box pb={10} ref={contenedor}>
            
            <TripResources 
                formData={formData} 
                setForm={setForm}
                tripMode={tripMode} 
                handleTripModeChange={handleTripModeChange}
                trailerType={trailerType} 
                handleTrailerTypeChange={handleTrailerTypeChange}
                setIsModalCajaExternaOpen={setIsModalCajaExternaOpen}
                options={{ activeDrivers, activeTrucks, activeTrailers, activeExternalTrailers }}
                loaders={{ drivers: loadingDrivers, trucks: loadingTrucks, trailers: loadingCajas, externalTrailers: loadingCajasExternas }}
                errors={{ drivers: errorDrivers, trucks: errorTrucks, trailers: errorCajas, externalTrailers: errorCajasExternas }}
            />

            <Typography variant="h6" fontWeight={600} gutterBottom sx={{ mt: 4, mb: 2 }}>Información del viaje</Typography>
            <Paper sx={{ mb: 3, p: 2, bgcolor: COLOR.LIENZO, border: `1px solid ${COLOR.BORDE}`, borderRadius: 2 }}>
                <Stack direction={{ xs: 'column', sm: 'row' }} alignItems="center" justifyContent="space-between" spacing={2}>
                    <Box>
                        <Typography variant="subtitle1" fontWeight={600} color={COLOR.TINTA}>Configuración inicial del viaje</Typography>
                        <Typography variant="body2" color="text.secondary">Indica si el conductor arranca con carga o debe hacer un movimiento en vacío primero.</Typography>
                    </Box>
                    
                    <Stack direction="row" spacing={1}>
                        <Button 
                            variant={etapas[0]?.stageType === variante.tipoEtapa ? 'contained' : 'outlined'} 
                            disableElevation
                            onClick={() => handleEtapaChange(0, 'stageType', variante.tipoEtapa)}
                            sx={{ fontWeight: 600 }}
                        >
                            {variante.textos.arrancaConCarga}
                        </Button>
                        <Button 
                            variant={etapas[0]?.stageType === 'emptyMileage' ? 'contained' : 'outlined'} 
                            color="secondary"
                            disableElevation
                            onClick={() => handleEtapaChange(0, 'stageType', 'emptyMileage')}
                            sx={{ fontWeight: 600 }}
                        >
                            Arranca vacío
                        </Button>
                    </Stack>
                </Stack>
            </Paper>
            <Stack spacing={3}>
                <ListaViva>
                    {etapas.map((etapa, index) => (
                        <TripStageItem 
                            key={llaves.llave(index)}
                            variante={variante}
                            etapa={etapa} 
                            index={index} 
                            errores={errores?.etapas[index]}
                            removeStage={removeStage} 
                            updateStage={updateStage}
                            handleEtapaChange={handleEtapaChange}
                            addStop={addStop} 
                            removeStop={removeStop} 
                            updateStop={updateStop}
                            openDocModal={openDocModal}
                            companyOptions={companyOptions}
                            warehouseOptions={warehouseOptions}
                            handleCreateCompany={handleCreateCompany}
                            handleCreateWarehouse={handleCreateWarehouse}
                            loadingStates={{ companies: loadingCompanies, creatingCompany: isCreatingCompany, warehouses: loadingWarehouses, creatingWarehouse: isCreatingWarehouse }}
                            origenes={origenes}
                        />
                    ))}
                </ListaViva>
            </Stack>

            <Stack direction="row" spacing={2} justifyContent="center" sx={{ mt: 4 }}>
                <Button variant="contained" onClick={() => addStage(variante.tipoAlAgregar)} startIcon={<AddCircleOutlineIcon />}>{variante.textos.agregar}</Button>
                <Button variant="outlined" color="secondary" onClick={() => addStage('emptyMileage')} startIcon={<AddCircleOutlineIcon />}>Agregar vacía</Button>
            </Stack>

            <Paper elevation={10} sx={{ position: 'fixed', bottom: 0, left: '250px', right: 0, p: 2, zIndex: 1000, textAlign: 'right', bgcolor: COLOR.BLANCO }}>
                <Box sx={{ maxWidth: '1600px', mx: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 2 }}>
                    <AvisoFaltan total={faltan} />
                    <Button variant="contained" size="large" color="success" startIcon={<SaveIcon />} onClick={handleSubmit} loading={enviando} sx={{ px: 6 }}>
                        GUARDAR VIAJE
                    </Button>
                </Box>
            </Paper>

            {modalAbierto && (
                <ModalArchivo
                    isOpen={modalAbierto}
                    onClose={() => { setModalAbierto(false); setModalTarget({ stageIndex: null, docType: null }); }}
                    onSave={handleGuardarDocumentoEtapa}
                    title={nombreDocumento(modalTarget.docType)}
                    valorActual={getDocValue()}
                    mostrarFechaVencimiento={mostrarFechaVencimientoModal} 
                />
            )}

            {IsModalCajaExternaOpen && (
                <ModalCajaExterna isOpen={IsModalCajaExternaOpen} onClose={() => setIsModalCajaExternaOpen(false)} onSave={handleSaveExternalCaja} />
            )}

        </Box>
    );
}

