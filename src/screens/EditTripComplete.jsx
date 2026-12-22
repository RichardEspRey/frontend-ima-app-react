//Componente para editar cabeceras de el trip sin restriccion de datos 

import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Swal from '@/components/ui/dialogo';
import { Box, Typography, CircularProgress, Alert, Container } from '@/components/ui/piezas';
import { format, parseISO } from 'date-fns';

import useFetchActiveDrivers from '../hooks/Edit_Trips_complete/useFetchActiveDrivers';
import useFetchActiveTrucks from '../hooks/Edit_Trips_complete/useFetchActiveTrucks';
import useFetchActiveTrailers from '../hooks/Edit_Trips_complete/useFetchActiveTrailers';

import useFetchActiveExternalTrailers from '../hooks/useFetchActiveExternalTrailers';
import useFetchCompanies from '../hooks/useFetchCompanies';
import useFetchWarehouses from '../hooks/useFetchWarehouses';
import GeneralTripInfoComplete from '../components/trip-form/GeneralTripInfoComplete';
import { initialBorderCrossingDocs, NORMAL_TRIP_DOCS_BY_COUNTRY, getDocumentUrl, normalizeDocType } from '../utils/tripFormConstants';
import '@/styles/formularioClasico.css';

import useGuardadoUnico from '../hooks/useGuardadoUnico';
import { comprobarGuardado } from '../utils/comprobarGuardado';
import EditTripHeader from '../components/EditTripForm/EditTripHeader';
import StageList from '../components/EditTripForm/StageList';
import ModalsContainer from '../components/EditTripForm/ModalsContainer';
import { esDtopsConGasto } from '../utils/gastoDtops';
import InvoiceModal from '../components/InvoiceModal';
import { mensajeDeError } from '../utils/errores';

const EditTripComplete = () => {
    const apiHost = import.meta.env.VITE_API_HOST;
    const { tripId } = useParams();
    const navigate = useNavigate();

    // --- STATE ---
    const [initialTripData, setInitialTripData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const { guardando, conCandado } = useGuardadoUnico();
    const [isCreatingCompany, setIsCreatingCompany] = useState(false);
    const [isCreatingWarehouse, setIsCreatingWarehouse] = useState(false);
    const [tripMode, setTripMode] = useState('individual');

    const [formData, setFormData] = useState({
        trip_number: '', driver_id: '', driver_id_second: '', driver_nombre: '', driver_second_nombre: '', truck_id: '', caja_id: '',
        caja_externa_id: '', caja_no_caja: '', caja_externa_no_caja: '', return_date: null, status: '', country_code: '',
        is_transnational: '0', transnational_number: '', movement_number: ''
    });
    const [etapas, setEtapas] = useState([]);
    const [trailerType, setTrailerType] = useState('interna');
    const [transnationalTrips, setTransnationalTrips] = useState([]);
    const [isContinuation, setIsContinuation] = useState(false);
    const [isExistingTransnationalTrip, setIsExistingTransnationalTrip] = useState(false);

    const getDocsByStageAndCountry = (stageType, country) => {
        if (stageType === 'borderCrossing') return { ...initialBorderCrossingDocs };
        if (stageType === 'normalTrip') return { ...(NORMAL_TRIP_DOCS_BY_COUNTRY[country] || {}) };
        return {};
    };


    // Modals
    const [modalAbierto, setModalAbierto] = useState(false);
    const [modalTarget, setModalTarget] = useState({ stageIndex: null, docType: null, stopIndex: null });
    const [mostrarFechaVencimientoModal, setMostrarFechaVencimientoModal] = useState(true);
    const [isModalCajaExternaOpen, setIsModalCajaExternaOpen] = useState(false);
    const [gastoDtops, setGastoDtops] = useState(null);
    const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
    const [selectedStageForInvoice, setSelectedStageForInvoice] = useState(null);

    // --- CUSTOM HOOKS ---
    const { activeDrivers, loading: loadingDrivers } = useFetchActiveDrivers();
    const { activeTrucks, loading: loadingTrucks } = useFetchActiveTrucks();
    const { activeTrailers, loading: loadingCajas } = useFetchActiveTrailers();
    const { activeExternalTrailers, loading: loadingCajasExternas, refetch: refetchExternalTrailers } = useFetchActiveExternalTrailers();
    const { activeCompanies, loading: loadingCompanies, refetchCompanies } = useFetchCompanies();
    const { activeWarehouses, loading: loadingWarehouses, refetchWarehouses } = useFetchWarehouses();

    // --- FETCH DATA ---
    useEffect(() => {
        const fetchTripDetails = async () => {
            if (!tripId) { setError("ID inválido"); setLoading(false); return; }
            setLoading(true); setError(null);
            try {
                const fd = new FormData();
                fd.append('op', 'getById');
                fd.append('trip_id', tripId);
                const res = await fetch(`${apiHost}/new_trips.php`, { method: 'POST', body: fd });
                const result = await res.json();

                if (res.ok && result.status === "success" && result.trip) {
                    setInitialTripData(result);
                    const trip = result.trip;

                    setFormData({
                        trip_number: trip.trip_number || '', driver_id: trip.driver_id || '', driver_id_second: trip.driver_id_second || '',
                        driver_nombre: trip.driver_nombre || '', driver_second_nombre: trip.driver_second_nombre || '', truck_id: trip.truck_id || '',
                        truck_unidad: trip.truck_unidad || '', caja_id: trip.caja_id || '', caja_no_caja: trip.caja_no_caja || '',
                        caja_externa_id: trip.caja_externa_id || '', caja_externa_no_caja: trip.caja_externa_no_caja || '',
                        return_date: trip.return_date ? parseISO(trip.return_date) : null, status: trip.status || 'In Transit', country_code: trip.country_code || '',
                        is_transnational: trip.is_transnational || '0', transnational_number: trip.transnational_number || '', movement_number: trip.movement_number || ''
                    });
                    setIsContinuation(!!trip.transnational_number);
                    setIsExistingTransnationalTrip(!!trip.transnational_number);

                    setTripMode(trip.driver_id_second ? 'team' : 'individual');
                    setTrailerType(trip.caja_externa_id ? 'externa' : 'interna');

                    const processedEtapas = result.etapas.map(etapa => {
                        const type = etapa.stageType || 'normalTrip';
                        let baseDocs = getDocsByStageAndCountry(type, trip.country_code);

                        if (Array.isArray(etapa.documentos_adjuntos)) {
                            etapa.documentos_adjuntos.forEach(doc => {
                                const tipo = normalizeDocType(doc.tipo_documento);
                                if (Object.hasOwn(baseDocs, tipo)) {
                                    baseDocs[tipo] = {
                                        fileName: doc.nombre_archivo?.split(/[\\/]/).pop() || 'Archivo existente',
                                        vencimiento: doc.fecha_vencimiento || null, file: null, document_id: doc.document_id, serverPath: doc.path_servidor_real
                                    };
                                }
                            });
                        }

                        const stops = Array.isArray(etapa.stops_in_transit) ? etapa.stops_in_transit.map(stop => ({
                            ...stop, bl_firmado_doc: stop.bl_firmado_doc ? {
                                fileName: stop.bl_firmado_doc.nombre_archivo?.split(/[\\/]/).pop() || 'Archivo',
                                vencimiento: stop.bl_firmado_doc.fecha_vencimiento || null, file: null, document_id: stop.bl_firmado_doc.document_id, serverPath: stop.bl_firmado_doc.path_servidor_real
                            } : null
                        })) : [];

                        return {
                            ...etapa, stageType: type, invoice_number: etapa.invoice_number || '',
                            loading_date: etapa.loading_date ? parseISO(etapa.loading_date) : null,
                            delivery_date: etapa.delivery_date ? parseISO(etapa.delivery_date) : null,
                            date_of_departure: etapa.date_of_departure ? parseISO(etapa.date_of_departure) : null, // 🚨 PERSISTENCIA NUEVA FECHA
                            documentos: baseDocs, stops_in_transit: stops, comments: etapa.comments || '', time_of_delivery: etapa.time_of_delivery || ''
                        };
                    });
                    setEtapas(processedEtapas);

                } else { throw new Error(result.message || 'No se pudo cargar el viaje'); }
            } catch (err) { setError(mensajeDeError(err)); Swal.fire('No se pudo completar la operación', mensajeDeError(err), 'error'); }
            finally { setLoading(false); }
        };
        fetchTripDetails();
    }, [tripId, apiHost]);

    // --- VIAJES TRANSNACIONALES (para vincular, según país base seleccionado) ---
    useEffect(() => {
        const tripYear = initialTripData?.trip?.trip_year;
        const oppositeCountry = formData.country_code === 'MX' ? 'US' : formData.country_code === 'US' ? 'MX' : '';

        if (formData.is_transnational !== '1' || !oppositeCountry || !tripYear || isExistingTransnationalTrip) {
            setTransnationalTrips([]);
            return;
        }

        const fd = new FormData();
        fd.append('op', 'get_transnational_trips');
        fd.append('country_code', oppositeCountry);
        fd.append('trip_year', tripYear);

        fetch(`${apiHost}/new_tripsv2.php`, { method: 'POST', body: fd })
            .then((res) => res.json())
            .then((data) => setTransnationalTrips(data.status === 'success' ? data.data || [] : []))
            .catch(() => setTransnationalTrips([]));
    }, [apiHost, formData.is_transnational, formData.country_code, initialTripData, isExistingTransnationalTrip]);

    // --- HANDLERS ---
    const handleFormChange = (name, value) => setFormData(p => ({ ...p, [name]: value }));
    const handleTransnationalChange = (checked) => {
        handleFormChange('is_transnational', checked ? '1' : '0');
        if (!checked) {
            setIsContinuation(false);
            setIsExistingTransnationalTrip(false);
            handleFormChange('transnational_number', '');
            handleFormChange('movement_number', '');
        }
    };
    const handleContinuationChange = (checked) => {
        setIsContinuation(checked);
        if (!checked) handleFormChange('transnational_number', '');
    };
    const handleTripModeChange = (mode) => {
        setTripMode(mode);
        if (mode === 'individual') { handleFormChange('driver_id_second', ''); handleFormChange('driver_second_nombre', ''); }
    };
    const handleTrailerTypeChange = (type) => {
        setTrailerType(type);
        type === 'interna' ? handleFormChange('caja_externa_id', '') : handleFormChange('caja_id', '');
    };

    const handleStageChange = (index, field, value) => {
        setEtapas(prev => {
            const copy = [...prev];
            copy[index] = { ...copy[index], [field]: value };
            if (field === 'ci_number' && copy[index].stageType === 'borderCrossing') {
                copy[index].estatus = value && value.trim() !== '' ? 'In Transit' : 'In Coming';
            }
            return copy;
        });
    };

    const handleStopChange = (stageIdx, stopIdx, field, value) => {
        setEtapas(prev => {
            const copy = [...prev];
            const stops = [...copy[stageIdx].stops_in_transit];
            stops[stopIdx] = { ...stops[stopIdx], [field]: value };
            copy[stageIdx].stops_in_transit = stops;
            return copy;
        });
    };

    const handleOpenInvoiceModal = (stageIndex) => {
        // Validar estatus
        if (!['In Transit', 'Almost Over', 'Completed'].includes(formData.status)) {
            Swal.fire('No permitido', 'Los invoices solo pueden generarse en viajes En Ruta o Finalizados.', 'warning');
            return;
        }
        const stage = etapas[stageIndex];
        if (String(stage.trip_stage_id).startsWith('new')) {
            Swal.fire('Guarda el viaje', 'Guarda el viaje antes de generar el invoice de esta etapa.', 'warning');
            return;
        }
        setSelectedStageForInvoice(stage);
        setInvoiceModalOpen(true);
    };

    const handleSaveInvoiceData = ({ stageId, invoice_number, invoice_file_path }) => {
        setEtapas(prev => prev.map(e => (
            String(e.trip_stage_id) === String(stageId)
                ? { ...e, invoice_number, invoice_file_path, has_invoice_generado: true }
                : e
        )));
    };

    // --- CREATORS ---
    const handleCreateEntity = async (inputValue, stageIdx, fieldKey, endpoint, op, refetch) => {
        const setter = fieldKey.includes('company') ? setIsCreatingCompany : setIsCreatingWarehouse;
        setter(true);
        try {
            const fd = new FormData(); fd.append('op', op);
            fd.append(fieldKey.includes('company') ? 'nombre_compania' : 'nombre_almacen', inputValue);
            const res = await fetch(`${apiHost}/${endpoint}`, { method: 'POST', body: fd });
            const result = await res.json();

            if (result.status === "success") {
                const entity = result.company || result.warehouse;
                const id = entity.company_id || entity.warehouse_id;
                const label = entity.nombre_compania || entity.nombre_almacen;
                refetch();
                if (stageIdx === null) handleFormChange(fieldKey, id); else handleStageChange(stageIdx, fieldKey, id);
                Swal.fire(`Creado: ${label}`, '', 'success'); return { value: id, label: label };
            } else { throw new Error(result.message); }
        } catch (e) { Swal.fire('No se pudo completar la operación', mensajeDeError(e), 'error'); } finally { setter(false); }
    };

    // --- MODAL & DOCS ---
    const abrirModal = (docType, stageIndex, stopIndex = null) => {
        setModalTarget({ stageIndex, docType, stopIndex });
        setModalAbierto(true);
        setMostrarFechaVencimientoModal(!['ima_invoice', 'doda', 'ci', 'entry', 'manifiesto', 'bl', 'orden_retiro', 'bl_firmado', 'bl_firmado_doc'].includes(docType));
    };

    const handleGuardarDocumento = (data) => {
        const { stageIndex, docType, stopIndex } = modalTarget;
        const esDtopsDeEtapa = esDtopsConGasto({ docType, stopIndex, archivo: data?.file, pais: formData.country_code });
        const dtopsPrevio = etapas[stageIndex]?.documentos?.DTOPS;
        setEtapas(prev => {
            const copy = [...prev];
            const newDoc = { fileName: data.fileName, vencimiento: data.vencimiento, file: data.file, hasNewFile: !!data.file, serverPath: null };
            if (stopIndex !== null) {
                const stops = [...copy[stageIndex].stops_in_transit];
                newDoc.document_id = stops[stopIndex][docType]?.document_id || null;
                stops[stopIndex][docType] = newDoc; copy[stageIndex].stops_in_transit = stops;
            } else {
                newDoc.document_id = copy[stageIndex].documentos[docType]?.document_id || null;
                copy[stageIndex].documentos = { ...copy[stageIndex].documentos, [docType]: newDoc };
            }
            return copy;
        });
        setModalAbierto(false);

        if (esDtopsDeEtapa) {
            setGastoDtops({ archivo: data.file, yaExistia: !!dtopsPrevio?.document_id });
        }
    };

    const getCurrentDocValueForModal = () => {
        const { stageIndex, docType, stopIndex } = modalTarget;
        if (stageIndex === null || !etapas[stageIndex]) return null;

        const doc = stopIndex !== null ? etapas[stageIndex].stops_in_transit?.[stopIndex]?.[docType] : etapas[stageIndex].documentos[docType];
        if (!doc) return null;

        const url = getDocumentUrl(doc, apiHost);
        return url === '#' ? doc : { ...doc, url };
    };

    // --- STAGE MANAGEMENT ---
    const agregarParadaEnRuta = (idx) => {
        setEtapas(prev => {
            const copy = [...prev]; const stops = [...(copy[idx].stops_in_transit || [])];
            stops.push({ stop_id: `new-stop-${Date.now()}`, location: '', stop_order: stops.length + 1, bl_firmado_doc: null, time_of_delivery: '' });
            copy[idx].stops_in_transit = stops; return copy;
        });
    };

    const eliminarParadaEnRuta = (stageIdx, stopIdx) => {
        Swal.fire({ title: '¿Eliminar parada?', icon: 'warning', showCancelButton: true, confirmButtonText: 'Eliminar', confirmButtonColor: '#c62828', cancelButtonText: 'Cancelar' }).then(r => {
            if (r.isConfirmed) setEtapas(prev => { const copy = [...prev]; copy[stageIdx].stops_in_transit = copy[stageIdx].stops_in_transit.filter((_, i) => i !== stopIdx); return copy; });
        });
    };

    const agregarNuevaEtapa = (type) => {
        const baseDocs = getDocsByStageAndCountry(type, formData.country_code);
        const newStage = {
            trip_stage_id: `new-stage-${Date.now()}`, stageType: type, invoice_number: '', origin: '', destination: '', estatus: type === 'borderCrossing' ? 'In Coming' : 'In Transit',
            documentos: baseDocs, stops_in_transit: [], comments: '', loading_date: null, delivery_date: null, date_of_departure: null
        };
        setEtapas(prev => [...prev, newStage].map((e, i) => ({ ...e, stage_number: i + 1 })));
    };

    const eliminarEtapa = (index) => {
        if (etapas.length <= 1) return Swal.fire('El viaje debe tener al menos una etapa', '', 'warning');
        Swal.fire({ title: '¿Eliminar etapa?', icon: 'warning', showCancelButton: true, confirmButtonText: 'Eliminar', confirmButtonColor: '#c62828', cancelButtonText: 'Cancelar' }).then(r => {
            if (r.isConfirmed) setEtapas(prev => prev.filter((_, i) => i !== index).map((e, i) => ({ ...e, stage_number: i + 1 })));
        });
    };

    // --- SAVE LOGIC ---
    const handleSaveChanges = async () => {
        if (!formData.driver_id || !formData.truck_id) return Swal.fire('Selecciona operador y camión', '', 'warning');

        const fd = new FormData(); fd.append('op', 'Update_complete'); fd.append('trip_id', tripId);
        fd.append('trip_number', formData.trip_number || ''); fd.append('return_date', formData.return_date ? format(formData.return_date, 'yyyy-MM-dd') : '');
        Object.entries(formData).forEach(([k, v]) => { if (!['status', 'trip_number', 'return_date'].includes(k)) fd.append(k, v || ''); });

        const etapasJson = etapas.map(etapa => {
            const docsMeta = Object.entries(etapa.documentos).map(([tipo, data]) => ({
                tipo_documento: tipo, document_id: data?.document_id, fileName: data?.fileName, vencimiento: data?.vencimiento, hasNewFile: data?.hasNewFile
            })).filter(d => d.fileName);

            const stopsJson = (etapa.stops_in_transit || []).map((stop, i) => ({
                stop_id: String(stop.stop_id).startsWith('new') ? null : stop.stop_id, location: stop.location, stop_order: i + 1, time_of_delivery: stop.time_of_delivery,
                bl_firmado_doc: stop.bl_firmado_doc ? { document_id: stop.bl_firmado_doc.document_id, fileName: stop.bl_firmado_doc.fileName, hasNewFile: stop.bl_firmado_doc.hasNewFile } : null
            }));

            return {
                trip_stage_id: String(etapa.trip_stage_id).startsWith('new') ? null : etapa.trip_stage_id, stage_number: etapa.stage_number, stageType: etapa.stageType,
                origin: etapa.origin, destination: etapa.destination, zip_code_origin: etapa.zip_code_origin, zip_code_destination: etapa.zip_code_destination,
                loading_date: etapa.loading_date ? format(etapa.loading_date, 'yyyy-MM-dd') : null, delivery_date: etapa.delivery_date ? format(etapa.delivery_date, 'yyyy-MM-dd') : null,
                date_of_departure: etapa.date_of_departure ? format(etapa.date_of_departure, 'yyyy-MM-dd') : null, 
                company_id: etapa.company_id, travel_direction: etapa.travel_direction, warehouse_origin_id: etapa.warehouse_origin_id, warehouse_destination_id: etapa.warehouse_destination_id,
                ci_number: etapa.ci_number, rate_tarifa: etapa.rate_tarifa, millas_pcmiller: etapa.millas_pcmiller, millas_pcmiller_practicas: etapa.millas_pcmiller_practicas,
                comments: etapa.comments, time_of_delivery: etapa.time_of_delivery, estatus: etapa.estatus, documentos: docsMeta, stops_in_transit: stopsJson
            };
        });
        fd.append('etapas', JSON.stringify(etapasJson));

        etapas.forEach((etapa, idx) => {
            Object.entries(etapa.documentos).forEach(([type, data]) => {
                if (data?.hasNewFile) { fd.append(`etapa_${idx}_doc_type_${type}_file`, data.file, data.fileName); if (data.document_id) fd.append(`etapa_${idx}_doc_type_${type}_replace_id`, data.document_id); }
            });
            (etapa.stops_in_transit || []).forEach((stop, sIdx) => {
                if (stop.bl_firmado_doc?.hasNewFile) { fd.append(`etapa_${idx}_stop_${sIdx}_bl_firmado_file`, stop.bl_firmado_doc.file, stop.bl_firmado_doc.fileName); if (stop.bl_firmado_doc.document_id) fd.append(`etapa_${idx}_stop_${sIdx}_bl_firmado_replace_id`, stop.bl_firmado_doc.document_id); }
            });
        });

        const initialIds = initialTripData?.etapas.map(e => e.trip_stage_id).filter(id => id) || [];
        const currentIds = etapas.map(e => e.trip_stage_id).filter(id => id);
        const deletedIds = initialIds.filter(id => !currentIds.includes(id));
        if (deletedIds.length) fd.append('deleted_stage_ids', JSON.stringify(deletedIds));

        try {
            const res = await fetch(`${apiHost}/new_trips.php`, { method: 'POST', body: fd });
            const result = await res.json();
            if (result.status === 'success') {
                let invoicesGuardados = true;
                try {
                    const invoicesPayload = etapas.map(e => ({ stage_number: e.stage_number, invoice_number: e.invoice_number }));
                    const fdInv = new FormData(); fdInv.append('op', 'update_invoices'); fdInv.append('trip_id', tripId); fdInv.append('invoices', JSON.stringify(invoicesPayload));
                    await comprobarGuardado(await fetch(`${apiHost}/update_invoices.php`, { method: 'POST', body: fdInv }));
                } catch (invErr) { invoicesGuardados = false; console.warn("Error guardando invoices:", invErr); }
                if (invoicesGuardados) Swal.fire('Cambios guardados', result.message, 'success');
                else Swal.fire('Invoices sin guardar', 'El viaje se guardó, pero los números de invoice no. Abre el viaje y guárdalo de nuevo.', 'warning');
                navigate('/admin-trips');
            } else { throw new Error(result.message); }
        } catch (e) { Swal.fire('No se pudo completar la operación', mensajeDeError(e), 'error'); }
    };

    const handleSaveExternalCaja = async (cajaData) => {
        const fd = new FormData(); fd.append('op', 'Alta'); Object.entries(cajaData).forEach(([k, v]) => fd.append(k, v));
        try {
            const res = await fetch(`${apiHost}/caja_externa.php`, { method: 'POST', body: fd });
            const r = await res.json();
            if (r.status === 'success') {
                handleFormChange('caja_externa_id', r.caja.caja_externa_id); handleFormChange('caja_externa_no_caja', r.caja.no_caja);
                handleFormChange('caja_id', ''); refetchExternalTrailers(); setIsModalCajaExternaOpen(false); Swal.fire('Caja creada', '', 'success');
            } else { throw new Error(r.message); }
        } catch (e) { Swal.fire('No se pudo completar la operación', mensajeDeError(e), 'error'); }
    };

    const options = {
        drivers: activeDrivers.map(d => ({ value: d.driver_id, label: d.nombre })), trucks: activeTrucks.map(t => ({ value: t.truck_id, label: t.unidad })),
        trailers: activeTrailers.map(c => ({ value: c.caja_id, label: c.no_caja })), externalTrailers: activeExternalTrailers.map(c => ({ value: c.caja_externa_id, label: c.no_caja })),
        companies: useMemo(() => activeCompanies.map(c => ({ value: c.company_id, label: c.nombre_compania })), [activeCompanies]),
        warehouses: useMemo(() => activeWarehouses.map(w => ({ value: w.warehouse_id, label: w.nombre_almacen })), [activeWarehouses])
    };

    if (loading) return <Box display="flex" justifyContent="center" mt={10}><CircularProgress /></Box>;
    if (error) return <Alert severity="error">{error}</Alert>;

    return (
        <Container maxWidth={false} disableGutters sx={{ pb: 10 }}>
            {/* Header Limpio */}
            <EditTripHeader 
                formData={formData} 
                tripId={tripId} 
                handleSaveChanges={() => conCandado(handleSaveChanges)}
                guardando={guardando}
                navigate={navigate} 
            />

            {/* General Info */}
            <GeneralTripInfoComplete
                formData={formData} handleFormChange={handleFormChange} tripMode={tripMode} handleTripModeChange={handleTripModeChange} trailerType={trailerType}
                handleTrailerTypeChange={handleTrailerTypeChange} isFormDisabled={formData.status === 'Completed'} options={options}
                loadingStates={{ drivers: loadingDrivers, trucks: loadingTrucks, trailers: loadingCajas, externalTrailers: loadingCajasExternas }}
                setIsModalCajaExternaOpen={setIsModalCajaExternaOpen}
                transnationalTrips={transnationalTrips}
                isContinuation={isContinuation}
                isExistingTransnationalTrip={isExistingTransnationalTrip}
                onTransnationalChange={handleTransnationalChange}
                onContinuationChange={handleContinuationChange}
            />

            {/* Listado de Etapas Limpio */}
            <StageList
                etapas={etapas}
                handleStageChange={handleStageChange} eliminarEtapa={eliminarEtapa} agregarParadaEnRuta={agregarParadaEnRuta} eliminarParadaEnRuta={eliminarParadaEnRuta}
                handleStopChange={handleStopChange} abrirModal={abrirModal} isFormDisabled={formData.status === 'Completed'} options={options}
                creators={{
                    createCompany: (val, idx, field) => handleCreateEntity(val, idx, field, 'companies.php', 'CreateCompany', refetchCompanies),
                    createWarehouse: (val, idx, field) => handleCreateEntity(val, idx, field, 'warehouses.php', 'CreateWarehouse', refetchWarehouses)
                }}
                loadingStates={{ companies: loadingCompanies || isCreatingCompany, warehouses: loadingWarehouses || isCreatingWarehouse }}
                apiHost={apiHost} agregarNuevaEtapa={agregarNuevaEtapa} handleOpenInvoiceModal={handleOpenInvoiceModal}
            />

            {/* Modales Limpios */}
            <ModalsContainer
                modalAbierto={modalAbierto} setModalAbierto={setModalAbierto} setModalTarget={setModalTarget} handleGuardarDocumento={handleGuardarDocumento}
                modalTarget={modalTarget} getCurrentDocValueForModal={getCurrentDocValueForModal} mostrarFechaVencimientoModal={mostrarFechaVencimientoModal}
                isModalCajaExternaOpen={isModalCajaExternaOpen} setIsModalCajaExternaOpen={setIsModalCajaExternaOpen} handleSaveExternalCaja={handleSaveExternalCaja}
                gastoDtops={gastoDtops} onCerrarGastoDtops={() => setGastoDtops(null)} tripNumber={formData.trip_number}
            />

            <InvoiceModal 
                isOpen={invoiceModalOpen}
                onClose={() => setInvoiceModalOpen(false)}
                stageData={selectedStageForInvoice}
                tripData={formData}
                onSaveInvoice={handleSaveInvoiceData}
            />
        </Container>
    );
};

export default EditTripComplete;