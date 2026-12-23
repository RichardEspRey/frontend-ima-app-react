import { useEffect, useState, useCallback } from "react";
import { Box, Typography, Container, Alert, Paper, Stack, Button } from "@/components/ui/piezas";
import { FormularioCargando } from '@/components/ui/cargando';
import { useParams, useNavigate } from "react-router-dom";
import useGuardadoUnico from '../../hooks/useGuardadoUnico';
import { useRevisarChoques } from '../../hooks/useRevisarChoques';
import { obtenerViaje } from '../../services/viajes';
import { crearNombrador, resumenConservados } from '../../utils/choquesViaje';
import { viajeAFormulario } from '../../utils/viajeFormulario';
import { comprobarGuardado } from '../../utils/comprobarGuardado';
import useFetchActiveDrivers from '../../hooks/useFetchActiveDrivers';
import useFetchActiveTrucks from '../../hooks/useFetchActiveTrucks';
import useFetchActiveTrailers from '../../hooks/useFetchActiveTrailers';
import useFetchActiveExternalTrailers from '../../hooks/useFetchActiveExternalTrailers';
import useFetchCompanies from '../../hooks/useFetchCompanies';
import useFetchWarehouses from '../../hooks/useFetchWarehouses';
import Swal from '@/components/ui/dialogo';
import { format } from "date-fns";
import { ArrowBack as ArrowBackIcon } from '../../components/ui/iconos';

import TripConfigPanel from "../../components/EditUpcoming/TripConfigPanel";
import TripFormRenderer from "../../components/EditUpcoming/TripFormRenderer";

import { mensajeDeError } from '../../utils/errores';

const EditUpComing = () => {
    const { tripId } = useParams();
    const navigate = useNavigate();
    const apiHost = import.meta.env.VITE_API_HOST;
    const currentYear = new Date().getFullYear();

    // Estados
    const [pais, setPais] = useState("");
    const [anio, setAnio] = useState(currentYear);
    const [tripNumber, setTripNumber] = useState("");
    const [viajeTransnacional, setViajeTransnacional] = useState(false);
    const [isContinuation, setIsContinuation] = useState(false);
    const [transnationalTrips, setTransnationalTrips] = useState([]);
    const [selectedTransnational, setSelectedTransnational] = useState("");
    const [movementNumber, setMovementNumber] = useState("");
    const [activeForm, setActiveForm] = useState(0);
    const [formKey, setFormKey] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const { guardando, conCandado } = useGuardadoUnico();
    const { revisar, dialogo } = useRevisarChoques();
    const [initialTripData, setInitialTripData] = useState(null);

    const [formData, setFormData] = useState({
        trip_number: "", driver_id: "", driver_id_second: "", driver_nombre: "",
        driver_second_nombre: "", truck_id: "", truck_unidad: "", caja_id: "",
        caja_no_caja: "", caja_externa_id: "", caja_externa_no_caja: "",
        return_date: null, status: "", country_code: ""
    });

    const [etapas, setEtapas] = useState([]);

    const { activeDrivers } = useFetchActiveDrivers();
    const { activeTrucks } = useFetchActiveTrucks();
    const { activeTrailers } = useFetchActiveTrailers();
    const { activeExternalTrailers } = useFetchActiveExternalTrailers();
    const { activeCompanies } = useFetchCompanies();
    const { activeWarehouses } = useFetchWarehouses();
    const options = {
        drivers: activeDrivers.map((d) => ({ value: d.driver_id, label: d.nombre })),
        trucks: activeTrucks.map((t) => ({ value: t.truck_id, label: t.unidad })),
        trailers: activeTrailers.map((c) => ({ value: c.caja_id, label: c.no_caja })),
        externalTrailers: activeExternalTrailers.map((c) => ({ value: c.caja_externa_id, label: c.no_caja })),
        companies: activeCompanies.map((c) => ({ value: c.company_id, label: c.nombre_compania })),
        warehouses: activeWarehouses.map((w) => ({ value: w.warehouse_id, label: w.nombre_almacen }))
    };

    // Helpers
    const tripYear2Digits = anio.toString().slice(-2);
    const oppositeCountry = pais === "MX" ? "US" : pais === "US" ? "MX" : "";

    useEffect(() => { if (pais === "MX") setActiveForm(0); }, [pais]);

    // FETCH DATA
    useEffect(() => {
        const fetchTripDetails = async () => {
            if (!tripId) { setError("ID inválido"); setLoading(false); return; }
            setLoading(true); setError(null);

            try {
                const result = await obtenerViaje(tripId);
                setInitialTripData(result);
                const trip = result.trip;

                setPais(trip.country_code || "");
                const fullYear = trip.trip_year ? 2000 + Number(trip.trip_year) : currentYear;
                setAnio(fullYear);
                setTripNumber(trip.trip_number || "");

                setViajeTransnacional(String(trip.is_transnational) === "1");
                setIsContinuation(!!trip.transnational_number);
                setSelectedTransnational(trip.transnational_number || "");
                setMovementNumber(trip.movement_number || "");

                const formulario = viajeAFormulario(result);
                setFormData(formulario.datos);

                setEtapas(formulario.etapas);
                if ((trip.country_code || "") === "MX") setActiveForm(0);
            } catch (err) { setError(mensajeDeError(err)); Swal.fire('No se pudo completar la operación', mensajeDeError(err), "error"); } 
            finally { setLoading(false); }
        };
        fetchTripDetails();
    }, [tripId, apiHost, currentYear]);

    const isEditMode = !!tripId;

    useEffect(() => {
        if (isEditMode || !pais || !anio) return;
        const formDatatrip = new FormData(); formDatatrip.append("op", "get_next_trip_number");
        formDatatrip.append("country_code", pais); formDatatrip.append("trip_year", tripYear2Digits);

        fetch(`${apiHost}/new_tripsv2.php`, { method: "POST", body: formDatatrip })
            .then((res) => res.json())
            .then((data) => { if (data.status === "success") setTripNumber(data.next_trip_number); else setTripNumber(""); })
            .catch(() => setTripNumber(""));
    }, [apiHost, pais, anio, tripYear2Digits, isEditMode]);

    useEffect(() => {
        if (!viajeTransnacional || !isContinuation || !oppositeCountry || !anio) return;
        const formDataTrans = new FormData(); formDataTrans.append("op", "get_transnational_trips");
        formDataTrans.append("country_code", oppositeCountry); formDataTrans.append("trip_year", tripYear2Digits);

        fetch(`${apiHost}/new_tripsv2.php`, { method: "POST", body: formDataTrans })
            .then((res) => res.json())
            .then((data) => { if (data.status === "success") setTransnationalTrips(data.data || []); else setTransnationalTrips([]); })
            .catch(() => setTransnationalTrips([]));
    }, [apiHost, viajeTransnacional, isContinuation, oppositeCountry, anio, tripYear2Digits]);

    const handleFormSuccess = useCallback(() => {
        setTripNumber(""); setViajeTransnacional(false); setIsContinuation(false);
        setSelectedTransnational(""); setMovementNumber(""); setFormKey((prev) => prev + 1);
    }, []);

    const handleTransnationalChange = (e) => {
        const checked = e.target.checked; setViajeTransnacional(checked);
        if (!checked) { setIsContinuation(false); setSelectedTransnational(""); setMovementNumber(""); setTransnationalTrips([]); }
    };
    const handleContinuationChange = (e) => {
        const checked = e.target.checked; setIsContinuation(checked);
        if (!checked) setSelectedTransnational("");
    };

    // SUBMIT (Se mantiene idéntico a tu lógica original para evitar fallos de guardado)
    const handleSaveChanges = async () => {
        let revision;
        try {
            revision = await revisar({
                tripId, base: initialTripData, datos: formData, etapas, nombrar: crearNombrador(options),
                estadoImpide: (ahora, antes) => ahora !== antes
            });
        } catch (e) { Swal.fire('No se pudo completar la operación', mensajeDeError(e), 'error'); return; }
        if (!revision) return;
        const { datos, etapas: etapasFinales, eliminadas, conservados } = revision;

        const fd = new FormData();
        fd.append("op", "UpdateUpcoming"); fd.append("trip_id", tripId);
        fd.append("trip_number", datos.trip_number || "");
        fd.append("return_date", datos.return_date ? format(datos.return_date, "yyyy-MM-dd") : "");

        Object.entries(datos).forEach(([k, v]) => { if (!["status", "trip_number", "return_date"].includes(k)) fd.append(k, v || ""); });

        const etapasJson = etapasFinales.map((etapa) => {
            const docsMeta = Object.entries(etapa.documentos || {}).map(([tipo, data]) => ({
                tipo_documento: tipo, document_id: data?.document_id, fileName: data?.fileName, vencimiento: data?.vencimiento, hasNewFile: data?.hasNewFile
            })).filter((d) => d.fileName);

            const stopsJson = (etapa.stops_in_transit || []).map((stop, i) => ({
                stop_id: String(stop.stop_id).startsWith("new") ? null : stop.stop_id, location: stop.location, stop_order: i + 1, time_of_delivery: stop.time_of_delivery,
                bl_firmado_doc: stop.bl_firmado_doc ? { document_id: stop.bl_firmado_doc.document_id, fileName: stop.bl_firmado_doc.fileName, hasNewFile: stop.bl_firmado_doc.hasNewFile } : null
            }));

            return {
                trip_stage_id: String(etapa.trip_stage_id).startsWith("new") ? null : etapa.trip_stage_id, stage_number: etapa.stage_number, stageType: etapa.stageType,
                origin: etapa.origin, destination: etapa.destination, zip_code_origin: etapa.zip_code_origin, zip_code_destination: etapa.zip_code_destination,
                loading_date: etapa.loading_date ? format(etapa.loading_date, "yyyy-MM-dd") : null, delivery_date: etapa.delivery_date ? format(etapa.delivery_date, "yyyy-MM-dd") : null,
                date_of_departure: etapa.date_of_departure ? format(etapa.date_of_departure, "yyyy-MM-dd") : null,
                company_id: etapa.company_id, travel_direction: etapa.travel_direction, warehouse_origin_id: etapa.warehouse_origin_id, warehouse_destination_id: etapa.warehouse_destination_id,
                ci_number: etapa.ci_number, rate_tarifa: etapa.rate_tarifa, millas_pcmiller: etapa.millas_pcmiller, millas_pcmiller_practicas: etapa.millas_pcmiller_practicas,
                comments: etapa.comments, time_of_delivery: etapa.time_of_delivery, estatus: etapa.estatus, documentos: docsMeta, stops_in_transit: stopsJson
            };
        });

        fd.append("etapas", JSON.stringify(etapasJson));

        etapasFinales.forEach((etapa, idx) => {
            Object.entries(etapa.documentos || {}).forEach(([type, data]) => {
                if (data?.hasNewFile) { fd.append(`etapa_${idx}_doc_type_${type}_file`, data.file, data.fileName); if (data.document_id) fd.append(`etapa_${idx}_doc_type_${type}_replace_id`, data.document_id); }
            });
            (etapa.stops_in_transit || []).forEach((stop, sIdx) => {
                if (stop.bl_firmado_doc?.hasNewFile) { fd.append(`etapa_${idx}_stop_${sIdx}_bl_firmado_file`, stop.bl_firmado_doc.file, stop.bl_firmado_doc.fileName); if (stop.bl_firmado_doc.document_id) fd.append(`etapa_${idx}_stop_${sIdx}_bl_firmado_replace_id`, stop.bl_firmado_doc.document_id); }
            });
        });

        if (eliminadas.length) fd.append('deleted_stage_ids', JSON.stringify(eliminadas));

        try {
            const res = await fetch(`${apiHost}/new_trips.php`, { method: "POST", body: fd });
            const result = await res.json();
            if (result.status === "success") {
                let invoicesGuardados = true;
                try {
                    const invoicesPayload = etapasFinales.map((e) => ({ stage_number: e.stage_number, invoice_number: e.invoice_number }));
                    const fdInv = new FormData(); fdInv.append("op", "update_invoices"); fdInv.append("trip_id", tripId); fdInv.append("invoices", JSON.stringify(invoicesPayload));
                    await comprobarGuardado(await fetch(`${apiHost}/update_invoices.php`, { method: "POST", body: fdInv }));
                } catch (invErr) { invoicesGuardados = false; console.warn("Error guardando invoices:", invErr); }
                if (invoicesGuardados) Swal.fire('Cambios guardados', resumenConservados(conservados) || result.message, 'success');
                else Swal.fire("Invoices sin guardar", "El viaje se guardó, pero los números de invoice no. Abre el viaje y guárdalo de nuevo.", "warning");
                navigate("/admin-trips");
            } else throw new Error(result.message);
        } catch (e) { Swal.fire('No se pudo completar la operación', mensajeDeError(e), "error"); }
    };

    // Objeto consolidado para pasarlo limpio al renderer
    const commonFormProps = {
        key: `tn-${formKey}`, tripNumber, countryCode: pais, tripYear: anio,
        isTransnational: viajeTransnacional, isContinuation, transnationalNumber: selectedTransnational,
        movementNumber, onSuccess: handleFormSuccess, initialTripData, etapas, setEtapas,
        formData, setFormData, onSaveOverride: () => conCandado(handleSaveChanges), guardando
    };

    if (loading) return <FormularioCargando />;

    return (
        <Container maxWidth={false} disableGutters sx={{ pb: 4 }}>
            {/* Header */}
            <Box sx={{ mb: 4, display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 2 }}>
                <Box>
                    <Typography variant="h4" component="h1" fontWeight={650} color="text.primary" gutterBottom>Editar Viaje (Up Coming)</Typography>
                    {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
                </Box>

                <Button 
                    variant="outlined" 
                    startIcon={<ArrowBackIcon />} 
                    onClick={() => navigate(-1)}
                    sx={{ 
                        color: 'text.secondary', 
                        borderColor: 'divider',
                        fontWeight: 600, 
                        textTransform: 'none',
                        bgcolor: 'var(--surface)',
                        px: 3,
                        boxShadow: '0px 1px 2px rgba(0, 0, 0, 0.05)',
                        '&:hover': {
                            bgcolor: 'var(--surface-3)',
                            borderColor: 'var(--line-strong)'
                        }
                    }}
                >
                    Cancelar
                </Button>
            </Box>

            {/* Panel Extraído */}
            <TripConfigPanel 
                pais={pais} setPais={setPais} anio={anio} setAnio={setAnio} tripNumber={tripNumber} tripYear2Digits={tripYear2Digits}
                viajeTransnacional={viajeTransnacional} handleTransnationalChange={handleTransnationalChange}
                isContinuation={isContinuation} handleContinuationChange={handleContinuationChange}
                selectedTransnational={selectedTransnational} setSelectedTransnational={setSelectedTransnational}
                transnationalTrips={transnationalTrips} oppositeCountry={oppositeCountry}
                movementNumber={movementNumber} setMovementNumber={setMovementNumber}
            />

            {/* Renderizador de Formularios Extraído */}
            <TripFormRenderer 
                pais={pais} 
                activeForm={activeForm} 
                handleTabChange={(e, val) => setActiveForm(val)} 
                formProps={commonFormProps} 
            />

            {dialogo}
        </Container>
    );
};

export default EditUpComing;