import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
    Button as BotonMui, Paper, TextField, Box, Typography, CircularProgress, Alert,
    Grid, Stack, FormControl, InputLabel, Select, MenuItem, TablePagination,
    Dialog, DialogTitle, DialogContent, DialogActions, IconButton,
    InputAdornment, Divider, ToggleButtonGroup, ToggleButton, Collapse
} from '@/components/ui/piezas';
import { MapContainer, TileLayer, Polyline, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ArrowsLeftRightIcon } from '@phosphor-icons/react/dist/csr/ArrowsLeftRight';
import { BuildingsIcon } from '@phosphor-icons/react/dist/csr/Buildings';
import { CalendarBlankIcon } from '@phosphor-icons/react/dist/csr/CalendarBlank';
import { FunnelSimpleIcon } from '@phosphor-icons/react/dist/csr/FunnelSimple';
import { IdentificationBadgeIcon } from '@phosphor-icons/react/dist/csr/IdentificationBadge';
import { MapPinIcon } from '@phosphor-icons/react/dist/csr/MapPin';
import { PackageIcon } from '@phosphor-icons/react/dist/csr/Package';
import { PencilSimpleIcon } from '@phosphor-icons/react/dist/csr/PencilSimple';
import { PlusIcon } from '@phosphor-icons/react/dist/csr/Plus';
import { RadioButtonIcon } from '@phosphor-icons/react/dist/csr/RadioButton';
import { TicketIcon } from '@phosphor-icons/react/dist/csr/Ticket';
import { TrashIcon } from '@phosphor-icons/react/dist/csr/Trash';
import { TruckIcon } from '@phosphor-icons/react/dist/csr/Truck';
import { UserIcon } from '@phosphor-icons/react/dist/csr/User';
import { XIcon } from '@phosphor-icons/react/dist/csr/X';
import { Add as AddIcon, ApartmentOutlined as ApartmentOutlinedIcon, ArrowForward as ArrowForwardIcon, Close as CloseIcon, Inventory2Outlined as Inventory2OutlinedIcon, LocalShippingOutlined as LocalShippingOutlinedIcon, PersonOutline as PersonOutlineIcon, PlaceOutlined as PlaceOutlinedIcon, ScheduleOutlined as ScheduleOutlinedIcon } from '../../components/ui/iconos';
import { Button } from '../../components/ui/button';
import { CampoOpciones, CampoTexto } from '../../components/ui/campo';
import { Pestanas } from '../../components/ui/pestanas';
import { Encabezado, FilaVacia, FilasCargando, Tabla, Td, Th, Tr } from '../../components/ui/tabla';
import { Tooltip } from '../../components/ui/tooltip';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import CreatableSelect from 'react-select/creatable';
import dayjs from 'dayjs';
import '../css/TripAdmin.css';
import { useNavigate } from 'react-router-dom';
import { CargaFallida } from '@/components/ui/cargaFallida';
import Swal from '@/components/ui/dialogo';

import { TripRow } from '../../components/TripRow';
import { useAuthStore } from '../../store/useAuthStore';
import HistorialDialog from '../../components/HistorialDialog';
import { ENTIDAD_HISTORIAL, PERMISO_HISTORIAL } from '../../utils/historial';
import { useViajesFiltrosStore } from '../../store/useViajesFiltrosStore';
import ModalCajaExterna from '../../components/ModalCajaExterna';
import RoadRepairModal from '../../components/RoadRepairModal';
import InspectionModal from '../../components/InspectionModal';
import AlmostOverCajaModal from '../../components/AlmostOverCajaModal';
import useFetchCompanies from '../../hooks/useFetchCompanies';
import BotonActualizar from '../../components/BotonActualizar';
import { selectStyles } from '../../utils/tripFormConstants';
import { useEncuestaEvento } from '../../hooks/useEncuestaEvento';
import { EVENTOS_ENCUESTA, RESULTADO_ENCUESTA } from '../../utils/encuestas';
import { mensajeDeError } from '../../utils/errores';
import { usePaginacion } from '@/hooks/usePaginacion';
import { Paginacion } from '@/components/ui/paginacion';

// ── Map helpers (ruta camión → Nuevo Laredo) ────────────────────────────────

const NUEVO_LAREDO = { lat: 27.4849, lon: -99.5164 };

function makeDotIcon(color, size = 14) {
    return L.divIcon({
        className: '',
        html: `<div style="width:${size}px;height:${size}px;border-radius:50%;background:${color};border:2.5px solid white;box-shadow:0 1px 5px rgba(0,0,0,.45)"></div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
    });
}

function FitBounds({ coords }) {
    const map = useMap();
    const prevRef = useRef(null);
    useEffect(() => {
        if (!coords || coords.length === 0) return;
        const key = coords[0]?.toString() + coords[coords.length - 1]?.toString();
        if (key === prevRef.current) return;
        prevRef.current = key;
        map.fitBounds(L.latLngBounds(coords), { padding: [40, 40] });
    }, [coords, map]);
    return null;
}

async function getRoute(points) {
    const coords = points.map((p) => `${p.lon},${p.lat}`).join(';');
    const res = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson`
    );
    const data = await res.json();
    if (data.code !== 'Ok') throw new Error('No se pudo calcular la ruta');
    return {
        miles: data.routes[0].distance / 1609.344,
        coords: data.routes[0].geometry.coordinates.map(([lon, lat]) => [lat, lon]),
    };
}

const FILTROS = [
    { campo: 'filterTrip', etiqueta: 'Trip Number', icono: TicketIcon },
    { campo: 'filterDriver', etiqueta: 'Driver', icono: UserIcon },
    { campo: 'filterTruck', etiqueta: 'Truck', icono: TruckIcon },
    { campo: 'filterTrailer', etiqueta: 'Trailer', icono: PackageIcon },
    { campo: 'filterOrigin', etiqueta: 'Origin', icono: RadioButtonIcon },
    { campo: 'filterDestination', etiqueta: 'Destination', icono: MapPinIcon },
    { campo: 'filterDirection', etiqueta: 'Direction', icono: ArrowsLeftRightIcon },
    { campo: 'filterCompany', etiqueta: 'Company', icono: BuildingsIcon },
    { campo: 'filterCI', etiqueta: 'CI', icono: IdentificationBadgeIcon },
];

const DIRECTION_OPTIONS = [
    { value: 'All', label: 'Todas las direcciones' },
    { value: 'Going Up', label: 'Going Up' },
    { value: 'Going Down', label: 'Going Down' }
];

const TABS_CONFIG = [
    { id: 4, label: "Programación de Viajes", permission: "viajes_tab_programacion" },
    { id: 0, label: "Up Coming", permission: "viajes_tab_upcoming" },
    { id: 1, label: "Despacho", permission: "viajes_tab_despacho" },
    { id: 2, label: "En Ruta", permission: "viajes_tab_en_ruta" },
    { id: 3, label: "Finalizados", permission: "viajes_tab_completados" }
];

const EMPTY_SCHEDULE_FORM = { operador_id: '', camion_id: '', caja_id: '', company_id: '', destino: '', salida: '' };



const parseJsonSafe = async (response) => {
    const text = await response.text();
    if (!text.trim()) return {};
    try {
        return JSON.parse(text);
    } catch {
        const match = text.match(/\{[\s\S]*\}/);
        if (match) { try { return JSON.parse(match[0]); } catch {} }
        return {};
    }
};

const SPECIAL_EDIT_USERS = new Set(['Blanca', 'Angelica', 'Israel', 'Richard']);
const ADMIN_COLUMN_USERS = new Set(['Osvaldo']);

const TripAdmin = () => {
    const { userPermissions, user } = useAuthStore();
    const veHistorial = userPermissions?.[PERMISO_HISTORIAL] === true;
    const [historialViaje, setHistorialViaje] = useState(null);
    const isAdmin = user?.tipo_usuario?.toLowerCase() === 'admin' || user?.name === 'Blanca';
    const canSpecialEdit = SPECIAL_EDIT_USERS.has(user?.name);
    const veColumnaAdmin = isAdmin || ADMIN_COLUMN_USERS.has(user?.name);
    const canManageInvoice = isAdmin || userPermissions?.viajes_invoice_fields === true;
    const navigate = useNavigate();
    const { pedirEncuesta, dialogoEncuesta } = useEncuestaEvento();

    const apiHost = import.meta.env.VITE_API_HOST;
    const [trips, setTrips] = useState([]);
    const [totalRows, setTotalRows] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const allowedTabs = useMemo(() => {
        if (!userPermissions) return [];
        return TABS_CONFIG.filter(tab => userPermissions[tab.permission] === true);
    }, [userPermissions]);

    const {
        tabValue, page, rowsPerPage, showFilters,
        filterTrip, filterDriver, filterTruck, filterTrailer, filterCompany,
        filterOrigin, filterDestination, filterDirection, filterCI,
        set: setEstado, setFiltro, limpiarFiltros,
    } = useViajesFiltrosStore();

    const activeFilterCount = useMemo(() => {
        return [filterTrip, filterDriver, filterTruck, filterTrailer, filterCompany, filterOrigin, filterDestination, filterCI]
            .filter(Boolean).length + (filterDirection && filterDirection !== 'All' ? 1 : 0);
    }, [filterTrip, filterDriver, filterTruck, filterTrailer, filterCompany, filterOrigin, filterDestination, filterDirection, filterCI]);

    // Programación de viajes
    const [scheduledTrips, setScheduledTrips] = useState([]);
    const [openScheduleModal, setOpenScheduleModal] = useState(false);
    const [scheduleForm, setScheduleForm] = useState(EMPTY_SCHEDULE_FORM);
    const [editingScheduleId, setEditingScheduleId] = useState(null);
    const [programacionData, setProgramacionData] = useState({ trucks: [], drivers: [], cajas: [], cajasExternas: [] });
    const [loadingProgramacion, setLoadingProgramacion] = useState(false);
    const [loadingScheduled, setLoadingScheduled] = useState(false);
    const [falloProgramacion, setFalloProgramacion] = useState(false);
    const [scheduleTrailerType, setScheduleTrailerType] = useState('interna');
    const [isModalCajaExternaOpen, setIsModalCajaExternaOpen] = useState(false);
    const [repairModalTrip, setRepairModalTrip] = useState(null);
    const [inspectionModalTrip, setInspectionModalTrip] = useState(null);
    const [almostOverModal, setAlmostOverModal] = useState({ open: false, tripId: null, tripNumber: null, countryCode: null });
    const [savingCajaStatus, setSavingCajaStatus] = useState(false);

    // Memorizados para no recrear el objeto en cada render (ej. el refresco de
    // permisos cada 15s en DashboardLayout): si la referencia cambiara sin que
    // el viaje realmente cambie, el useEffect de los modales se reinicia y
    // parece que "recargan" solos mientras están abiertos.
    const repairInitialTrip = useMemo(() => (repairModalTrip ? {
        trip_id: repairModalTrip.trip_id,
        formatted_trip: repairModalTrip.trip_number,
        operador: repairModalTrip.driver_nombre || '',
        truck_id: repairModalTrip.truck_id ? String(repairModalTrip.truck_id) : '',
    } : null), [repairModalTrip]);

    const inspectionInitialTrip = useMemo(() => (inspectionModalTrip ? {
        trip_id: inspectionModalTrip.trip_id,
        formatted_trip: inspectionModalTrip.trip_number,
        operador: inspectionModalTrip.driver_nombre || '',
        truck_id: inspectionModalTrip.truck_id ? String(inspectionModalTrip.truck_id) : '',
    } : null), [inspectionModalTrip]);
    const [isCreatingCompany, setIsCreatingCompany] = useState(false);
    const { activeCompanies, loading: loadingCompanies, refetchCompanies } = useFetchCompanies();
    const companyOptions = useMemo(() => activeCompanies.map(c => ({ value: c.company_id, label: c.nombre_compania })), [activeCompanies]);

    // Mapa: ruta del camión seleccionado hacia Nuevo Laredo
    const [selectedMapTripId, setSelectedMapTripId] = useState(null);
    const [mapRouteCoords, setMapRouteCoords] = useState(null);
    const [mapMarkers, setMapMarkers] = useState(null);
    const [mapLoading, setMapLoading] = useState(false);
    const [mapError, setMapError] = useState('');

    useEffect(() => {
        if (allowedTabs.length > 0 && !allowedTabs.some(t => t.id === tabValue)) {
            setEstado({ tabValue: allowedTabs[0].id });
        }
    }, [allowedTabs, tabValue, setEstado]);

    const fetchTrips = useCallback(async () => {
        setLoading(true);
        setError(null);


        try {
            const formData = new FormData();
            formData.append('op', 'getPaginated');
            formData.append('page', page);
            formData.append('limit', rowsPerPage);
            formData.append('tabValue', tabValue);
            formData.append('filterTrip', filterTrip);
            formData.append('filterDriver', filterDriver);
            formData.append('filterTruck', filterTruck);
            formData.append('filterTrailer', filterTrailer);
            formData.append('filterCompany', filterCompany);
            formData.append('filterOrigin', filterOrigin);
            formData.append('filterDestination', filterDestination);
            formData.append('filterDirection', filterDirection);
            formData.append('filterCI', filterCI);

            if (user?.id) formData.append('user_id', user.id);
            if (user?.tipo_usuario) formData.append('user_type', user.tipo_usuario);

            const response = await fetch(`${apiHost}/new_tripsv2.php`, { method: 'POST', body: formData });
            const result = await response.json();

            if (response.ok && result.status === "success") {
                setTrips(result.trips || []);
                setTotalRows(result.total || 0);
            } else {
                throw new Error(result.message || 'No se pudieron cargar los viajes.');
            }
        } catch (err) {
            setError(mensajeDeError(err));
            setTrips([]);
        } finally {
            setLoading(false);
        }
    }, [apiHost, page, rowsPerPage, tabValue, filterTrip, filterDriver, filterTruck, filterTrailer, filterCompany, filterOrigin, filterDestination, filterDirection, filterCI]);

    useEffect(() => { if (tabValue !== 4) fetchTrips(); }, [fetchTrips, tabValue]);

    const fetchProgramacionData = useCallback(async () => {
        setLoadingProgramacion(true);
        try {
            const formData = new FormData();
            formData.append('op', 'dashboard');
            const response = await fetch(`${apiHost}/Programacion_viajes.php`, { method: 'POST', body: formData });
            const result = await response.json();
            if (response.ok && result.status === 'success') {
                setProgramacionData({
                    trucks: result.trucks || [],
                    drivers: result.drivers || [],
                    cajas: result.cajas || [],
                    cajasExternas: result.cajas_externas || []
                });
            } else {
                throw new Error(result.message || 'No se pudieron cargar los datos.');
            }
        } catch (err) {
            Swal.fire('No se pudieron cargar los datos de programación', mensajeDeError(err), 'error');
        } finally {
            setLoadingProgramacion(false);
        }
    }, [apiHost]);

    const fetchScheduledTrips = useCallback(async () => {
        setLoadingScheduled(true);
        try {
            const formData = new FormData();
            formData.append('op', 'getAll');
            const response = await fetch(`${apiHost}/Programacion_viajes.php`, { method: 'POST', body: formData });
            const result = await response.json();
            if (response.ok && result.status === 'success') {
                setScheduledTrips(result.data || []);
                setFalloProgramacion(false);
            } else {
                throw new Error(result.message || 'No se pudieron cargar las programaciones.');
            }
        } catch (err) {
            console.error('Error al cargar las programaciones:', err);
            setFalloProgramacion(true);
        } finally {
            setLoadingScheduled(false);
        }
    }, [apiHost]);

    const actualizarPantalla = useCallback(async () => {
        const enProgramacion = tabValue === 4;

        await Promise.all([
            fetchTrips(),
            refetchCompanies(),
            ...(enProgramacion ? [fetchProgramacionData(), fetchScheduledTrips()] : []),
        ]);
    }, [tabValue, fetchTrips, refetchCompanies, fetchProgramacionData, fetchScheduledTrips]);

    useEffect(() => {
        if (tabValue === 4) {
            fetchProgramacionData();
            fetchScheduledTrips();
        } else {
            setSelectedMapTripId(null);
            setMapRouteCoords(null);
            setMapMarkers(null);
            setMapError('');
        }
    }, [tabValue, fetchProgramacionData, fetchScheduledTrips]);

    const handleSelectTripRow = async (trip) => {
        if (selectedMapTripId === trip.id) {
            setSelectedMapTripId(null);
            setMapRouteCoords(null);
            setMapMarkers(null);
            setMapError('');
            return;
        }

        const lat = parseFloat(trip.last_latitude);
        const lon = parseFloat(trip.last_longitude);
        if (isNaN(lat) || isNaN(lon)) {
            Swal.fire('Sin ubicación', 'Este camión no tiene una ubicación registrada.', 'warning');
            return;
        }

        setSelectedMapTripId(trip.id);
        setMapRouteCoords(null);
        setMapMarkers(null);
        setMapError('');
        setMapLoading(true);

        try {
            const truckGeo = { lat, lon };
            const route = await getRoute([truckGeo, NUEVO_LAREDO]);
            setMapRouteCoords(route.coords);
            setMapMarkers({ truck: truckGeo, destination: NUEVO_LAREDO });
        } catch (err) {
            setMapError(mensajeDeError(err, 'No se pudo calcular la ruta.'));
        } finally {
            setMapLoading(false);
        }
    };

    const handleTabChange = (newValue) => setEstado({ tabValue: newValue, page: 0 });
    const handleFilterChange = (campo, value) => setFiltro({ [campo]: value });

    const handleEditTrip = (tripId) => navigate(tabValue === 0 ? `/edit-trip-upcoming/${tripId}` : `/edit-trip/${tripId}`);
    const handleSummary = (tripId) => navigate(`/ResumenTrip/${tripId}`);

    const handleAlmostOverTrip = async (tripId, tripNumber) => {
        if (!tripId) return;
        const encuesta = await pedirEncuesta({
            evento: EVENTOS_ENCUESTA.ALMOST_OVER_VIAJE,
            contextoId: tripId,
            titulo: `Después del viaje · #${tripNumber}`,
            textoConfirmar: 'Guardar y marcar Almost Over',
        });
        if (encuesta === RESULTADO_ENCUESTA.CANCELADA) return;
        if (encuesta !== RESULTADO_ENCUESTA.GUARDADA) {
            const confirmation = await Swal.fire({ title: '¿Marcar el viaje como Almost Over?', text: `Viaje #${tripNumber}.`, icon: 'info', showCancelButton: true, confirmButtonText: 'Continuar', cancelButtonText: 'Cancelar' });
            if (!confirmation.isConfirmed) return;
        }
        try {
            const formData = new FormData(); formData.append('op', 'AlmostOverTrip'); formData.append('trip_id', tripId);
            const response = await fetch(`${apiHost}/new_trips.php`, { method: 'POST', body: formData });
            const result = await response.json();
            if (response.ok && result.status === 'success') {
                const nota = encuesta === RESULTADO_ENCUESTA.PENDIENTE ? ' La encuesta Después del viaje quedó pendiente en Encuestas.' : '';
                Swal.fire('Viaje marcado como Almost Over', nota.trim(), 'success');
                fetchTrips();
            }
            else throw new Error(result.error || result.message);
        } catch (err) { Swal.fire('No se pudo completar la operación', mensajeDeError(err), 'error'); }
    };

    const handleOpenAlmostOverModal = (tripId, tripNumber, countryCode, isCajaExterna) => {
        if (!tripId) return;
        // Las cajas externas no son nuestras: no se registra su status, se marca directo
        if (isCajaExterna) return handleAlmostOverTrip(tripId, tripNumber);
        setAlmostOverModal({ open: true, tripId, tripNumber, countryCode });
    };

    const handleCloseAlmostOverModal = () => {
        if (savingCajaStatus) return;
        setAlmostOverModal({ open: false, tripId: null, tripNumber: null, countryCode: null });
    };

    const handleConfirmCajaStatus = async (cajaStatus) => {
        const { tripId, tripNumber } = almostOverModal;
        if (!tripId || !cajaStatus) return;
        setSavingCajaStatus(true);
        try {
            const formData = new FormData();
            formData.append('op', 'add_status_caja_trips');
            formData.append('trip_id', tripId);
            formData.append('status', cajaStatus);
            const response = await fetch(`${apiHost}/new_tripsv2.php`, { method: 'POST', body: formData });
            const result = await parseJsonSafe(response);
            if (!response.ok || result.status !== 'success') {
                throw new Error(result.message || 'No se pudo registrar el status de la caja.');
            }
            setAlmostOverModal({ open: false, tripId: null, tripNumber: null, countryCode: null });
            await handleAlmostOverTrip(tripId, tripNumber);
        } catch (err) {
            Swal.fire('No se pudo completar la operación', mensajeDeError(err), 'error');
        } finally {
            setSavingCajaStatus(false);
        }
    };

    const handleFinalizeTrip = async (tripId, tripNumber) => {
        if (!tripId) return;
        const now = dayjs().format('YYYY-MM-DDTHH:mm');
        const inputStyle = 'width:100%;padding:8px;border:1px solid var(--line-strong);border-radius:4px;font-size:15px;box-sizing:border-box';
        const confirmation = await Swal.fire({
            title: '¿Finalizar viaje?',
            html: `
                <p style="margin:0 0 12px">Viaje #${tripNumber} quedará finalizado. Indica las fechas de inicio y término.</p>
                <div style="text-align:left">
                    <label for="swal-fecha-inicio" style="font-weight:600;font-size:14px">Fecha de inicio</label>
                    <input id="swal-fecha-inicio" type="datetime-local" max="${now}" style="${inputStyle};margin:4px 0 12px">
                    <label for="swal-fecha-fin" style="font-weight:600;font-size:14px">Fecha final</label>
                    <input id="swal-fecha-fin" type="datetime-local" max="${now}" value="${now}" style="${inputStyle};margin-top:4px">
                </div>`,
            icon: 'warning',
            focusConfirm: false,
            showCancelButton: true,
            confirmButtonText: 'Guardar',
            cancelButtonText: 'Cancelar',
            preConfirm: () => {
                const inicio = document.getElementById('swal-fecha-inicio').value;
                const fin = document.getElementById('swal-fecha-fin').value;
                if (!inicio || !fin) return Swal.showValidationMessage('Selecciona la fecha de inicio y la fecha final.');
                if (dayjs(fin).isAfter(dayjs())) return Swal.showValidationMessage('La fecha final no puede ser futura.');
                if (!dayjs(inicio).isBefore(dayjs(fin))) return Swal.showValidationMessage('La fecha de inicio debe ser anterior a la fecha final.');
                return { inicio, fin };
            },
        });
        if (confirmation.isConfirmed) {
            try {
                const formData = new FormData(); formData.append('op', 'FinalizeTrip'); formData.append('trip_id', tripId);
                formData.append('fecha_inicio', dayjs(confirmation.value.inicio).format('YYYY-MM-DD HH:mm:ss'));
                formData.append('fecha_finalizacion', dayjs(confirmation.value.fin).format('YYYY-MM-DD HH:mm:ss'));
                const response = await fetch(`${apiHost}/new_trips.php`, { method: 'POST', body: formData });
                const result = await response.json();
                if (response.ok && result.status === 'success') { Swal.fire('Viaje finalizado', result.message, 'success'); fetchTrips(); }
                else throw new Error(result.error || result.message);
            } catch (err) { Swal.fire('No se pudo completar la operación', mensajeDeError(err), 'error'); }
        }
    };

    const handleSpecialEdit = (tripId) => navigate(`/edit-trip-complete/${tripId}`);

    const handleReactivateTrip = async (tripId, tripNumber, isEnRuta = false) => {
        if (!tripId) return;
        let reactivationType = '';
        if (isEnRuta) {
            const result = await Swal.fire({ title: 'Reactivar viaje', text: `El viaje #${tripNumber} se reactivará para operadores.`, icon: 'question', showCancelButton: true, confirmButtonText: 'Operadores', cancelButtonText: 'Cancelar', confirmButtonColor: '#c62828' });
            if (!result.isConfirmed) return;
            reactivationType = 'operadores';
        } else {
            const result = await Swal.fire({ title: 'Reactivar viaje', text: `Selecciona el tipo de reactivación`, icon: 'question', showDenyButton: true, showCancelButton: true, confirmButtonText: 'Administrativos', denyButtonText: 'Operadores', cancelButtonText: 'Cancelar', confirmButtonColor: 'var(--accion)', denyButtonColor: '#c62828' });
            if (result.isDismissed) return;
            if (result.isConfirmed) reactivationType = 'admin';
            else if (result.isDenied) reactivationType = 'operadores';
        }
        if (!reactivationType) return;
        try {
            const formData = new FormData(); formData.append('op', 'activate_trip'); formData.append('trip_id', tripId); formData.append('type', reactivationType);
            const response = await fetch(`${apiHost}/new_trips.php`, { method: 'POST', body: formData });
            const responseResult = await response.json();
            if (response.ok && responseResult.status === 'success') { Swal.fire(`Viaje reactivado`, '', 'success'); fetchTrips(); }
            else throw new Error(responseResult.error || responseResult.message);
        } catch (err) { Swal.fire('No se pudo completar la operación', mensajeDeError(err), 'error'); }
    };

    const handleSalida = async (tripId, tripNumber) => {
        if (!tripId) return;
        const encuesta = await pedirEncuesta({
            evento: EVENTOS_ENCUESTA.SALIDA_VIAJE,
            contextoId: tripId,
            titulo: `Antes del viaje · #${tripNumber}`,
            textoConfirmar: 'Guardar y dar salida',
        });
        if (encuesta === RESULTADO_ENCUESTA.CANCELADA) return;
        if (encuesta !== RESULTADO_ENCUESTA.GUARDADA) {
            const confirm = await Swal.fire({ title: '¿Confirmar salida?', text: `El viaje #${tripNumber} cambiará a In Transit.`, icon: 'question', showCancelButton: true, confirmButtonText: 'Dar salida', cancelButtonText: 'Cancelar' });
            if (!confirm.isConfirmed) return;
        }
        try {
            const formData = new FormData(); formData.append('op', 'salida_trip'); formData.append('trip_id', tripId);
            const response = await fetch(`${apiHost}/new_tripsv2.php`, { method: 'POST', body: formData });
            const result = await response.json();
            if (response.ok && result.status === 'success') {
                const nota = encuesta === RESULTADO_ENCUESTA.PENDIENTE ? ' La encuesta Antes del viaje quedó pendiente en Encuestas.' : '';
                Swal.fire('Salida registrada', `${result.message || ''}${nota}`, 'success');
                fetchTrips();
            }
            else throw new Error(result.message || result.error);
        } catch (err) { Swal.fire('No se pudo completar la operación', mensajeDeError(err), 'error'); }
    };

    const handleDeleteTrip = async (tripId, tripNumber) => {
        if (!tripId) return;
        const confirm = await Swal.fire({ title: '¿Eliminar viaje?', text: `El viaje #${tripNumber} se eliminará de forma permanente.`, icon: 'warning', showCancelButton: true, confirmButtonText: 'Eliminar', confirmButtonColor: '#c62828', cancelButtonText: 'Cancelar' });
        if (!confirm.isConfirmed) return;
        try {
            const formData = new FormData(); formData.append('op', 'delete_trip'); formData.append('trip_id', tripId);
            const response = await fetch(`${apiHost}/new_trips.php`, { method: 'POST', body: formData });
            const result = await response.json();
            if (response.ok && result.status === 'success') { Swal.fire('Viaje eliminado', result.message, 'success'); fetchTrips(); }
            else throw new Error(result.message || result.error);
        } catch (err) { Swal.fire('No se pudo completar la operación', mensajeDeError(err), 'error'); }
    };

    const handleOpenScheduleModal = (trip = null) => {
        if (trip) {
            const cajaValue = trip.caja_externa_id ? `e_${trip.caja_externa_id}` : (trip.caja_id ? `i_${trip.caja_id}` : '');
            setScheduleForm({
                operador_id: trip.driver_id ? String(trip.driver_id) : '',
                camion_id:   trip.truck_id  ? String(trip.truck_id)  : '',
                caja_id:     cajaValue,
                company_id:  trip.company_id ? String(trip.company_id) : '',
                destino:     trip.destino || '',
                salida:      trip.salida    ? trip.salida.slice(0, 16) : ''
            });
            setScheduleTrailerType(cajaValue.startsWith('e_') ? 'externa' : 'interna');
            setEditingScheduleId(trip.id);
        } else {
            setScheduleForm(EMPTY_SCHEDULE_FORM);
            setScheduleTrailerType('interna');
            setEditingScheduleId(null);
        }
        setOpenScheduleModal(true);
    };

    const handleCloseScheduleModal = () => {
        setOpenScheduleModal(false);
        setScheduleForm(EMPTY_SCHEDULE_FORM);
        setScheduleTrailerType('interna');
        setEditingScheduleId(null);
    };

    const handleScheduleFormChange = (field, value) => {
        setScheduleForm(prev => ({ ...prev, [field]: value }));
    };

    const handleScheduleTrailerTypeChange = (type) => {
        if (!type) return;
        setScheduleTrailerType(type);
        setScheduleForm(prev => ({ ...prev, caja_id: '' }));
    };

    const handleSaveExternalCaja = async (cajaData) => {
        const fd = new FormData();
        fd.append('op', 'Alta');
        Object.entries(cajaData).forEach(([k, v]) => fd.append(k, v));
        try {
            const res = await fetch(`${apiHost}/caja_externa.php`, { method: 'POST', body: fd });
            const result = await res.json();
            if (result.status === 'success' && result.caja) {
                Swal.fire('Caja externa registrada', '', 'success');
                setProgramacionData(prev => ({ ...prev, cajasExternas: [...prev.cajasExternas, result.caja] }));
                setScheduleTrailerType('externa');
                setScheduleForm(prev => ({ ...prev, caja_id: `e_${result.caja.caja_externa_id}` }));
                    setIsModalCajaExternaOpen(false);
            } else {
                throw new Error(result.message || 'No se pudo registrar la caja externa.');
            }
        } catch (err) {
            Swal.fire('No se pudo completar la operación', mensajeDeError(err), 'error');
        }
    };

    const handleCreateCompany = async (inputValue) => {
        setIsCreatingCompany(true);
        try {
            const fd = new FormData();
            fd.append('op', 'CreateCompany');
            fd.append('nombre_compania', inputValue);
            const res = await fetch(`${apiHost}/companies.php`, { method: 'POST', body: fd });
            const result = await res.json();
            if (result.status === 'success') {
                const { company_id, nombre_compania } = result.company;
                refetchCompanies();
                handleScheduleFormChange('company_id', company_id);
                Swal.fire(`Creado: ${nombre_compania}`, '', 'success');
                return { value: company_id, label: nombre_compania };
            } else {
                throw new Error(result.message);
            }
        } catch (err) {
            Swal.fire('No se pudo completar la operación', mensajeDeError(err), 'error');
        } finally {
            setIsCreatingCompany(false);
        }
    };

    const handleSaveSchedule = async () => {
        const { operador_id, camion_id, caja_id, company_id, destino, salida } = scheduleForm;
        if (!destino || !salida) {
            Swal.fire('Campos obligatorios', 'Completa el destino y la fecha de salida.', 'warning');
            return;
        }
        const isCajaExterna = String(caja_id).startsWith('e_');
        const numericCajaId = caja_id ? String(caja_id).replace(/^[ie]_/, '') : '';
        try {
            const formData = new FormData();
            formData.append('op', editingScheduleId !== null ? 'update' : 'insert');
            if (editingScheduleId !== null) formData.append('id', editingScheduleId);
            formData.append('driver_id', operador_id);
            formData.append('truck_id',  camion_id);
            formData.append('caja_id',         isCajaExterna ? '' : numericCajaId);
            formData.append('caja_externa_id', isCajaExterna ? numericCajaId : '');
            formData.append('company_id', company_id);
            formData.append('destino', destino);
            formData.append('salida',    salida);
            const response = await fetch(`${apiHost}/Programacion_viajes.php`, { method: 'POST', body: formData });
            const result = await parseJsonSafe(response);
            if (response.ok && result.status === 'success') {
                await Swal.fire('Cambios guardados', result.message || 'Cambios guardados', 'success');
                fetchScheduledTrips();
                handleCloseScheduleModal();
            } else {
                throw new Error(result.message || 'No se pudo guardar.');
            }
        } catch (err) {
            Swal.fire('No se pudo completar la operación', mensajeDeError(err), 'error');
        }
    };

    const handleDeleteSchedule = async (id) => {
        const confirm = await Swal.fire({ title: '¿Eliminar viaje programado?', text: 'Esta acción no se puede deshacer.', icon: 'warning', showCancelButton: true, confirmButtonText: 'Eliminar', confirmButtonColor: '#c62828', cancelButtonText: 'Cancelar' });
        if (!confirm.isConfirmed) return;
        try {
            const formData = new FormData();
            formData.append('op', 'delete');
            formData.append('id', id);
            const response = await fetch(`${apiHost}/Programacion_viajes.php`, { method: 'POST', body: formData });
            const result = await parseJsonSafe(response);
            if (response.ok && result.status === 'success') {
                if (selectedMapTripId === id) {
                    setSelectedMapTripId(null);
                    setMapRouteCoords(null);
                    setMapMarkers(null);
                    setMapError('');
                }
                fetchScheduledTrips();
            } else {
                throw new Error(result.message || 'No se pudo eliminar.');
            }
        } catch (err) {
            Swal.fire('No se pudo completar la operación', mensajeDeError(err), 'error');
        }
    };

    const getDriverName = (id) => programacionData.drivers.find(d => String(d.driver_id) === String(id))?.nombre || '-';
    const getTruckUnidad = (id) => programacionData.trucks.find(t => String(t.truck_id) === String(id))?.unidad || '-';
    const getCajaLabel = (key) => {
        if (!key) return '-';
        const k = String(key);
        if (k.startsWith('i_')) return programacionData.cajas.find(c => String(c.caja_id) === k.slice(2))?.no_caja || k;
        if (k.startsWith('e_')) return programacionData.cajasExternas.find(c => String(c.caja_externa_id) === k.slice(2))?.no_caja || k;
        return k;
    };

    const getTripMissingDocs = (trip) => {
        if (!Array.isArray(trip.etapas) || trip.etapas.length === 0) return { total: 0, list: [] };

        let totalFaltantes = 0;
        let listaFaltantes = [];

        trip.etapas.forEach(etapa => {
            if (etapa.documentos_faltantes > 0) {
                totalFaltantes += etapa.documentos_faltantes;
                if (Array.isArray(etapa.documentos_faltantes_lista)) {
                    const faltantesEtapa = etapa.documentos_faltantes_lista.map(doc => `E${etapa.stage_number}: ${doc}`);
                    listaFaltantes = [...listaFaltantes, ...faltantesEtapa];
                }
            }
        });

        return { total: totalFaltantes, list: listaFaltantes };
    };

    const isUpcomingTab = tabValue === 0;
    const isDespachoTab = tabValue === 1;
    const isEnRutaTab = tabValue === 2;
    const isProgramacionTab = tabValue === 4;
    const showDocsColumn = isUpcomingTab || isDespachoTab;

    const currentTableColSpan = showDocsColumn ? 8 : 9;

    const valoresFiltro = { filterTrip, filterDriver, filterTruck, filterTrailer, filterOrigin, filterDestination, filterDirection, filterCompany, filterCI };
    const filtrosVisibles = FILTROS.filter(f => f.campo !== 'filterCI' || canManageInvoice);
    const filtrosActivos = FILTROS.filter(f => valoresFiltro[f.campo] && valoresFiltro[f.campo] !== 'All');
    const programados = scheduledTrips.length;
    const paginasProgramadas = usePaginacion(scheduledTrips);

    if (allowedTabs.length === 0) {
        return (
            <div>
                <h1 className="mb-4 text-2xl font-semibold tracking-[-0.015em] text-fg">Administrador de viajes</h1>
                <Alert severity="warning">No tienes permiso para ver esta sección.</Alert>
            </div>
        );
    }

    return (
        <div>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold tracking-[-0.015em] text-fg">Administrador de viajes</h1>
                </div>

                <div className="flex flex-wrap gap-2">
                    <BotonActualizar onActualizar={actualizarPantalla} />
                    <Button variant="contorno" onClick={() => navigate('/estatus-cajas')}><PackageIcon />Estatus de cajas</Button>
                    {(isAdmin || userPermissions?.viajes_crear) && (
                        <Button onClick={() => navigate('/CrearViaje')}><PlusIcon weight="bold" />Crear nuevo viaje</Button>
                    )}
                </div>
            </div>

            <Pestanas etiqueta="Etapas de los viajes" valor={tabValue} onCambio={handleTabChange} opciones={allowedTabs} className="mb-4" />

            {isProgramacionTab ? (
                <div>
                    <div className="mb-3 flex items-center justify-between gap-4">
                        <p className="text-sm text-fg-muted">
                            {loadingScheduled ? 'Cargando programaciones…' : falloProgramacion && programados === 0 ? '' : `${programados} viaje${programados === 1 ? '' : 's'} programado${programados === 1 ? '' : 's'}`}
                        </p>
                        <Button onClick={() => handleOpenScheduleModal()}><PlusIcon weight="bold" />Programar viaje</Button>
                    </div>

                    {falloProgramacion && <CargaFallida que="las programaciones" hayDatos={programados > 0} cargando={loadingScheduled} onReintentar={fetchScheduledTrips} />}

                    <Tabla pie={programados > paginasProgramadas.props.tamanos[0] && <Paginacion {...paginasProgramadas.props} sinMarco />}>
                        <Encabezado>
                            <Th>Operador</Th>
                            <Th>Camión</Th>
                            <Th>Distancia Nv Laredo</Th>
                            <Th>Caja</Th>
                            <Th>Caja externa</Th>
                            <Th>Compañía</Th>
                            <Th>Destino</Th>
                            <Th>Salida</Th>
                            <Th className="text-right">Acciones</Th>
                        </Encabezado>
                        <tbody>
                            {loadingScheduled ? (
                                <FilasCargando columnas={9} filas={5} />
                            ) : programados === 0 ? (
                                <FilaVacia
                                    columnas={9}
                                    icono={CalendarBlankIcon}
                                    titulo={falloProgramacion ? 'Sin datos por mostrar' : 'No hay viajes programados'}
                                    texto={falloProgramacion ? undefined : 'Usa «Programar viaje» para reservar operador, camión y caja.'}
                                />
                            ) : (
                                paginasProgramadas.visibles.map(trip => (
                                    <Tr
                                        key={trip.id}
                                        data-activa={selectedMapTripId === trip.id}
                                        onClick={() => handleSelectTripRow(trip)}
                                        className="cursor-pointer"
                                    >
                                        <Td className="font-semibold text-fg">{trip.driver_nombre || '-'}</Td>
                                        <Td>{trip.truck_unidad || '-'}</Td>
                                        <Td className={trip.dist_nv_l != null ? undefined : 'text-fg-subtle'}>
                                            {trip.dist_nv_l != null ? `${trip.dist_nv_l} Km` : 'No obtenido'}
                                        </Td>
                                        <Td>{trip.caja_numero || '-'}</Td>
                                        <Td>{trip.caja_externa_numero || '-'}</Td>
                                        <Td>{trip.nombre_compania || '-'}</Td>
                                        <Td>{trip.destino || '-'}</Td>
                                        <Td className="whitespace-nowrap">{trip.salida ? dayjs(trip.salida).format('DD/MM/YYYY HH:mm') : '-'}</Td>
                                        <Td>
                                            <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                                                <Button size="sm" variant="exito" className="mr-1" onClick={() => navigate('/CrearViaje', { state: { presetTrip: trip } })}>Aprobar</Button>
                                                <Tooltip texto="Editar">
                                                    <Button size="icono-sm" variant="discreto" aria-label="Editar" onClick={() => handleOpenScheduleModal(trip)}><PencilSimpleIcon /></Button>
                                                </Tooltip>
                                                <Tooltip texto="Eliminar">
                                                    <Button size="icono-sm" variant="discreto" aria-label="Eliminar" className="hover:bg-(--red-50) hover:text-(--red-700)" onClick={() => handleDeleteSchedule(trip.id)}><TrashIcon /></Button>
                                                </Tooltip>
                                            </div>
                                        </Td>
                                    </Tr>
                                ))
                            )}
                        </tbody>
                    </Tabla>

                    {selectedMapTripId && (
                        <section className="mt-4 overflow-hidden rounded-lg border border-line bg-surface shadow-1">
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
                                <h2 className="text-base font-semibold text-fg">
                                    Ruta a Nuevo Laredo, camión {scheduledTrips.find(t => t.id === selectedMapTripId)?.truck_unidad || ''}
                                </h2>
                                <div className="flex gap-4 text-xs font-medium text-fg-muted">
                                    <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[#9c27b0]" />Camión</span>
                                    <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[#f44336]" />Nuevo Laredo</span>
                                    <span className="flex items-center gap-1.5"><span className="h-[3px] w-5 rounded-full bg-[#1976d2]" />Ruta</span>
                                </div>
                            </div>
                            <Box sx={{ position: 'relative', height: 420 }}>
                                {mapLoading && (
                                    <Stack alignItems="center" justifyContent="center"
                                        sx={{ position: 'absolute', inset: 0, zIndex: 1000, bgcolor: 'var(--surface)' }}>
                                        <CircularProgress size={32} />
                                        <Typography variant="caption" color="text.secondary" sx={{ mt: 1 }}>
                                            Calculando ruta…
                                        </Typography>
                                    </Stack>
                                )}

                                {mapError && !mapLoading && (
                                    <Alert severity="error" sx={{ position: 'absolute', top: 8, left: 8, right: 8, zIndex: 1000 }}>
                                        {mapError}
                                    </Alert>
                                )}

                                <MapContainer
                                    key={selectedMapTripId}
                                    center={[NUEVO_LAREDO.lat, NUEVO_LAREDO.lon]}
                                    zoom={6}
                                    style={{ height: '100%', width: '100%' }}
                                >
                                    <TileLayer
                                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                    />

                                    {mapRouteCoords && <FitBounds coords={mapRouteCoords} />}

                                    {mapRouteCoords && (
                                        <Polyline
                                            positions={mapRouteCoords}
                                            pathOptions={{ color: '#1976d2', weight: 4, opacity: 0.9 }}
                                        />
                                    )}

                                    {mapMarkers?.truck && (
                                        <Marker position={[mapMarkers.truck.lat, mapMarkers.truck.lon]} icon={makeDotIcon('#9c27b0', 16)}>
                                            <Popup>Camión {scheduledTrips.find(t => t.id === selectedMapTripId)?.truck_unidad || ''}</Popup>
                                        </Marker>
                                    )}
                                    {mapMarkers?.destination && (
                                        <Marker position={[mapMarkers.destination.lat, mapMarkers.destination.lon]} icon={makeDotIcon('#f44336', 16)}>
                                            <Popup>Nuevo Laredo, Tamps.</Popup>
                                        </Marker>
                                    )}
                                </MapContainer>
                            </Box>
                        </section>
                    )}
                </div>
            ) : (
                <>
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                        <Button
                            variant="contorno"
                            aria-expanded={showFilters}
                            aria-controls="filtros-viajes"
                            onClick={() => setEstado({ showFilters: !showFilters })}
                        >
                            <FunnelSimpleIcon />{showFilters ? 'Ocultar filtros' : 'Mostrar filtros'}
                            {activeFilterCount > 0 && (
                                <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded bg-accion px-1 text-2xs font-semibold text-white">{activeFilterCount}</span>
                            )}
                        </Button>

                        {filtrosActivos.map(f => (
                            <span key={f.campo} className="flex h-9 items-center gap-1.5 rounded-md bg-accion-suave pr-1 pl-3 text-sm text-marca-texto">
                                {f.etiqueta}: <span className="font-semibold">{valoresFiltro[f.campo]}</span>
                                <button
                                    type="button"
                                    data-slot="quitar-filtro"
                                    aria-label={`Quitar filtro ${f.etiqueta}`}
                                    onClick={() => handleFilterChange(f.campo, f.campo === 'filterDirection' ? 'All' : '')}
                                    className="flex size-7 items-center justify-center rounded transition-colors hover:bg-surface focus-visible:ring-[3px] focus-visible:ring-anillo"
                                >
                                    <XIcon weight="bold" className="size-3" />
                                </button>
                            </span>
                        ))}
                        {activeFilterCount > 0 && <Button variant="discreto" onClick={() => limpiarFiltros()}>Limpiar filtros</Button>}
                    </div>

                    <Collapse in={showFilters} unmountOnExit>
                        <div id="filtros-viajes" className="mb-4 grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-x-4 gap-y-3.5 rounded-lg border border-line bg-surface p-4 shadow-1">
                            {filtrosVisibles.map(({ campo, etiqueta, icono }) => campo === 'filterDirection' ? (
                                <CampoOpciones
                                    key={campo} etiqueta={etiqueta} icono={icono} opciones={DIRECTION_OPTIONS}
                                    value={filterDirection} onChange={(e) => handleFilterChange(campo, e.target.value)}
                                />
                            ) : (
                                <CampoTexto
                                    key={campo} etiqueta={etiqueta} icono={icono}
                                    value={valoresFiltro[campo]} onChange={(e) => handleFilterChange(campo, e.target.value)}
                                />
                            ))}
                        </div>
                    </Collapse>

                    {error && <CargaFallida que="los viajes" cargando={loading} onReintentar={fetchTrips} />}

                    <Tabla
                        fijarUltima
                        aria-busy={loading}
                        pie={
                            <TablePagination
                                rowsPerPageOptions={[25, 50, 100]} component="div" count={totalRows} rowsPerPage={rowsPerPage} page={page}
                                onPageChange={(e, newPage) => setEstado({ page: newPage })}
                                onRowsPerPageChange={(e) => setEstado({ rowsPerPage: parseInt(e.target.value, 10), page: 0 })}
                            />
                        }
                    >
                        <Encabezado>
                            <Th><span className="sr-only">Etapas</span></Th>
                            <Th>Trip</Th>
                            <Th>Driver(s)</Th>
                            <Th>Truck</Th>
                            <Th>Trailer</Th>
                            {!showDocsColumn && <Th>Salida</Th>}
                            {showDocsColumn && <Th>Docs. faltantes</Th>}
                            <Th>Estatus</Th>
                            {!showDocsColumn && <Th>Regreso</Th>}
                            <Th className="text-right">Acciones</Th>
                        </Encabezado>
                        <tbody>
                            {loading ? (
                                <FilasCargando columnas={currentTableColSpan} />
                            ) : trips.length === 0 ? (
                                <FilaVacia
                                    columnas={currentTableColSpan}
                                    icono={TruckIcon}
                                    titulo={error ? 'Sin datos por mostrar' : 'No hay viajes en esta pestaña'}
                                    texto={!error && activeFilterCount > 0 ? 'Ningún viaje coincide con los filtros.' : undefined}
                                    accion={!error && activeFilterCount > 0 && <Button size="sm" variant="contorno" onClick={() => limpiarFiltros()}>Limpiar filtros</Button>}
                                />
                            ) : (
                                    trips.map((trip) => {
                                        const { total, list } = getTripMissingDocs(trip);
                                        return (
                                            <TripRow
                                                key={trip.trip_id}
                                                trip={trip}
                                                isAdmin={veColumnaAdmin}
                                                canSpecialEdit={canSpecialEdit}
                                                canManageInvoice={canManageInvoice}
                                                isCompletedTab={tabValue === 3}
                                                isDespachoTab={isDespachoTab}
                                                isUpcomingTab={isUpcomingTab}
                                                isEnRutaTab={isEnRutaTab}
                                                onEdit={handleEditTrip}
                                                showDocsColumn={showDocsColumn}
                                                documentosFaltantes={total}
                                                documentosFaltantesLista={list}
                                                colSpanOverride={currentTableColSpan}
                                                onDelete={handleDeleteTrip}
                                                onAlmostOver={handleOpenAlmostOverModal}
                                                onFinalize={handleFinalizeTrip}
                                                onReactivate={(tripId, tripNumber) => handleReactivateTrip(tripId, tripNumber, isEnRutaTab)}
                                                onSpecialEdit={handleSpecialEdit}
                                                onSalida={handleSalida}
                                                onSummary={handleSummary}
                                                onOpenRoadRepair={setRepairModalTrip}
                                                onOpenInspection={setInspectionModalTrip}
                                                onHistorial={veHistorial ? setHistorialViaje : undefined}
                                            />
                                        );
                                    })
                            )}
                        </tbody>
                    </Tabla>
                </>
            )}

            <Dialog open={openScheduleModal} onClose={handleCloseScheduleModal} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: '8px' } }}>
                <DialogTitle sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', pb: 1 }}>
                    <Box>
                        <Typography variant="overline" sx={{ color: 'var(--fg-subtle)', fontWeight: 600, fontSize: '0.72rem' }}>
                            Programación de Viajes
                        </Typography>
                        <Typography variant="h6" fontWeight={650} color="var(--fg)" sx={{ mt: -0.25 }}>
                            {editingScheduleId !== null ? 'Editar viaje programado' : 'Programar viaje'}
                        </Typography>
                    </Box>
                    <IconButton aria-label="Cerrar" size="small" onClick={handleCloseScheduleModal} sx={{ mt: 0.5 }}>
                        <CloseIcon fontSize="small" />
                    </IconButton>
                </DialogTitle>
                <DialogContent>
                    {loadingProgramacion ? (
                        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                            <CircularProgress size={32} sx={{ color: 'var(--fg-subtle)' }} />
                        </Box>
                    ) : (
                        <Stack spacing={2.5} sx={{ mt: 0.5 }}>
                            {(scheduleForm.operador_id || scheduleForm.camion_id || scheduleForm.caja_id) && (
                                <Stack
                                    direction="row" alignItems="center" spacing={1} flexWrap="wrap"
                                    sx={{ p: 1.5, bgcolor: 'var(--surface-2)', border: '1px solid var(--line)', borderRadius: 2 }}
                                >
                                    <Typography variant="body2" fontWeight={600} color={scheduleForm.operador_id ? 'var(--fg)' : 'var(--fg-faint)'}>
                                        {scheduleForm.operador_id ? getDriverName(scheduleForm.operador_id) : 'Operador'}
                                    </Typography>
                                    <ArrowForwardIcon sx={{ fontSize: 14, color: 'var(--fg-faint)' }} />
                                    <Typography variant="body2" fontWeight={600} color={scheduleForm.camion_id ? 'var(--fg)' : 'var(--fg-faint)'}>
                                        {scheduleForm.camion_id ? getTruckUnidad(scheduleForm.camion_id) : 'Camión'}
                                    </Typography>
                                    <ArrowForwardIcon sx={{ fontSize: 14, color: 'var(--fg-faint)' }} />
                                    <Typography variant="body2" fontWeight={600} color={scheduleForm.caja_id ? 'var(--fg)' : 'var(--fg-faint)'}>
                                        {scheduleForm.caja_id ? getCajaLabel(scheduleForm.caja_id) : 'Caja'}
                                    </Typography>
                                </Stack>
                            )}

                            <Box>
                                <Typography variant="overline" sx={{ color: 'var(--fg-subtle)', fontWeight: 600, fontSize: '0.72rem' }}>
                                    Recursos
                                </Typography>
                                <Grid container spacing={2} sx={{ mt: 0.25 }}>
                                    <Grid size={12}>
                                        <FormControl fullWidth>
                                            <InputLabel id="sel-operador-label" shrink>Operador</InputLabel>
                                            <Select
                                                labelId="sel-operador-label"
                                                displayEmpty
                                                notched
                                                value={scheduleForm.operador_id}
                                                label="Operador"
                                                startAdornment={<InputAdornment position="start"><PersonOutlineIcon sx={{ fontSize: 20, color: 'var(--fg-subtle)', ml: 0.5 }} /></InputAdornment>}
                                                onChange={(e) => handleScheduleFormChange('operador_id', e.target.value)}
                                                renderValue={(val) => {
                                                    if (!val) return <Typography color="text.disabled" variant="body1">Selecciona un operador</Typography>;
                                                    const d = programacionData.drivers.find(x => String(x.driver_id) === val);
                                                    return d ? (
                                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                            <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: d.disponible ? '#22c55e' : '#ef4444', flexShrink: 0 }} />
                                                            {d.nombre}
                                                        </Box>
                                                    ) : val;
                                                }}
                                            >
                                                {programacionData.drivers.map(d => (
                                                    <MenuItem key={d.driver_id} value={String(d.driver_id)}>
                                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                            <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: d.disponible ? '#22c55e' : '#ef4444', flexShrink: 0 }} />
                                                            {d.nombre}
                                                        </Box>
                                                    </MenuItem>
                                                ))}
                                            </Select>
                                        </FormControl>
                                    </Grid>
                                    <Grid size={{ xs: 12, sm: 6 }}>
                                        <FormControl fullWidth>
                                            <InputLabel id="sel-camion-label" shrink>Camión</InputLabel>
                                            <Select
                                                labelId="sel-camion-label"
                                                displayEmpty
                                                notched
                                                value={scheduleForm.camion_id}
                                                label="Camión"
                                                startAdornment={<InputAdornment position="start"><LocalShippingOutlinedIcon sx={{ fontSize: 20, color: 'var(--fg-subtle)', ml: 0.5 }} /></InputAdornment>}
                                                onChange={(e) => handleScheduleFormChange('camion_id', e.target.value)}
                                                renderValue={(val) => {
                                                    if (!val) return <Typography color="text.disabled" variant="body1">Selecciona un camión</Typography>;
                                                    const t = programacionData.trucks.find(x => String(x.truck_id) === val);
                                                    return t ? (
                                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                            <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: t.disponible ? '#22c55e' : '#ef4444', flexShrink: 0 }} />
                                                            <Box>
                                                                <Typography variant="body2" lineHeight={1.2}>{t.unidad}</Typography>
                                                                <Typography variant="caption" color="text.secondary">Dist. Nv Laredo: {t.dist_nv_l ?? 'N/A'}</Typography>
                                                            </Box>
                                                        </Box>
                                                    ) : val;
                                                }}
                                            >
                                                {programacionData.trucks.map(t => (
                                                    <MenuItem key={t.truck_id} value={String(t.truck_id)}>
                                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                            <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: t.disponible ? '#22c55e' : '#ef4444', flexShrink: 0 }} />
                                                            <Box>
                                                                <Typography variant="body2" lineHeight={1.2}>{t.unidad}</Typography>
                                                                <Typography variant="caption" color="text.secondary">Dist. Nv Laredo: {t.dist_nv_l ?? 'N/A'}</Typography>
                                                            </Box>
                                                        </Box>
                                                    </MenuItem>
                                                ))}
                                            </Select>
                                        </FormControl>
                                    </Grid>
                                    <Grid size={12}>
                                        <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.5 }}>
                                            <ApartmentOutlinedIcon sx={{ fontSize: 18, color: 'var(--fg-subtle)' }} />
                                            <Typography variant="body2" fontWeight={600} color="var(--fg-2)">Compañía</Typography>
                                        </Stack>
                                        <CreatableSelect
                                            value={companyOptions.find(opt => opt.value === scheduleForm.company_id) || null}
                                            onChange={(sel) => handleScheduleFormChange('company_id', sel?.value || '')}
                                            onCreateOption={handleCreateCompany}
                                            options={companyOptions}
                                            isLoading={loadingCompanies || isCreatingCompany}
                                            isClearable
                                            styles={selectStyles}
                                            placeholder="Seleccionar/crear compañía…"
                                            formatCreateLabel={(v) => `Crear "${v}"`}
                                        />
                                    </Grid>
                                    <Grid size={12}>
                                        <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 1.25 }}>
                                            <Inventory2OutlinedIcon sx={{ fontSize: 18, color: 'var(--fg-subtle)' }} />
                                            <Typography variant="body2" fontWeight={600} color="var(--fg-2)">Caja</Typography>
                                            <ToggleButtonGroup
                                                value={scheduleTrailerType}
                                                exclusive
                                                size="small"
                                                onChange={(e, val) => handleScheduleTrailerTypeChange(val)}
                                                sx={{
                                                    ml: 'auto',
                                                    '& .ImaToggleButton-root': {
                                                        textTransform: 'none', fontWeight: 600, fontSize: '0.78rem',
                                                        px: 1.5, py: 0.3, color: 'var(--fg-subtle)', borderColor: 'var(--line)',
                                                        '&.Ima-selected': { bgcolor: 'var(--accion)', color: '#fff', '&:hover': { bgcolor: 'var(--accion-hover)' } },
                                                    },
                                                }}
                                            >
                                                <ToggleButton value="interna">Interna</ToggleButton>
                                                <ToggleButton value="externa">Externa</ToggleButton>
                                            </ToggleButtonGroup>
                                        </Stack>

                                        {scheduleTrailerType === 'interna' ? (
                                            <FormControl fullWidth>
                                                <InputLabel id="sel-caja-label" shrink>Caja interna</InputLabel>
                                                <Select
                                                    labelId="sel-caja-label"
                                                    displayEmpty
                                                    notched
                                                    value={scheduleForm.caja_id}
                                                    label="Caja interna"
                                                    onChange={(e) => handleScheduleFormChange('caja_id', e.target.value)}
                                                    renderValue={(val) => {
                                                        if (!val) return <Typography color="text.disabled" variant="body1">Selecciona una caja interna</Typography>;
                                                        return getCajaLabel(val);
                                                    }}
                                                >
                                                    {programacionData.cajas.length === 0 && (
                                                        <MenuItem disabled value="">No hay cajas internas disponibles</MenuItem>
                                                    )}
                                                    {programacionData.cajas.map(c => (
                                                        <MenuItem key={`i_${c.caja_id}`} value={`i_${c.caja_id}`}>
                                                            {c.no_caja}{c.no_placa ? ` — ${c.no_placa}` : ''}
                                                        </MenuItem>
                                                    ))}
                                                </Select>
                                            </FormControl>
                                        ) : (
                                            <Stack direction="row" spacing={1}>
                                                <FormControl fullWidth>
                                                    <InputLabel id="sel-caja-externa-label" shrink>Caja externa</InputLabel>
                                                    <Select
                                                        labelId="sel-caja-externa-label"
                                                        displayEmpty
                                                        notched
                                                        value={scheduleForm.caja_id}
                                                        label="Caja externa"
                                                        onChange={(e) => handleScheduleFormChange('caja_id', e.target.value)}
                                                        renderValue={(val) => {
                                                            if (!val) return <Typography color="text.disabled" variant="body1">Selecciona una caja externa</Typography>;
                                                            return getCajaLabel(val);
                                                        }}
                                                    >
                                                        {programacionData.cajasExternas.length === 0 && (
                                                            <MenuItem disabled value="">No hay cajas externas registradas</MenuItem>
                                                        )}
                                                        {programacionData.cajasExternas.map(c => (
                                                            <MenuItem key={`e_${c.caja_externa_id}`} value={`e_${c.caja_externa_id}`}>
                                                                {c.no_caja}{c.placas ? ` — ${c.placas}` : ''}
                                                            </MenuItem>
                                                        ))}
                                                    </Select>
                                                </FormControl>
                                                <Tooltip title="Registrar nueva caja externa">
                                                    <BotonMui
                                                        variant="outlined"
                                                        onClick={() => setIsModalCajaExternaOpen(true)}
                                                        sx={{ minWidth: 44, px: 0, borderColor: 'var(--line-strong)', color: 'var(--fg)', borderRadius: 2 }}
                                                    >
                                                        <AddIcon fontSize="small" />
                                                    </BotonMui>
                                                </Tooltip>
                                            </Stack>
                                        )}
                                    </Grid>
                                </Grid>
                            </Box>

                            <Divider sx={{ borderColor: 'var(--line)' }} />

                            <Box>
                                <Typography variant="overline" sx={{ color: 'var(--fg-subtle)', fontWeight: 600, fontSize: '0.72rem' }}>
                                    Detalles del viaje
                                </Typography>
                                <Grid container spacing={2} sx={{ mt: 0.25 }}>
                                    <Grid size={12}>
                                        <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.5 }}>
                                            <PlaceOutlinedIcon sx={{ fontSize: 18, color: 'var(--fg-subtle)' }} />
                                            <Typography variant="body2" fontWeight={600} color="var(--fg-2)">Destino</Typography>
                                        </Stack>
                                        <TextField
                                            fullWidth
                                            size="small"
                                            value={scheduleForm.destino}
                                            onChange={(e) => handleScheduleFormChange('destino', e.target.value)}
                                            placeholder="Escribe el destino…"
                                        />
                                    </Grid>
                                    <Grid size={12}>
                                        <TextField
                                            label="Salida"
                                            type="datetime-local"
                                            fullWidth
                                            value={scheduleForm.salida}
                                            onChange={(e) => handleScheduleFormChange('salida', e.target.value)}
                                            InputLabelProps={{ shrink: true }}
                                            InputProps={{ startAdornment: <InputAdornment position="start"><ScheduleOutlinedIcon sx={{ fontSize: 20, color: 'var(--fg-subtle)' }} /></InputAdornment> }}
                                        />
                                    </Grid>
                                </Grid>
                            </Box>
                        </Stack>
                    )}
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2.5, pt: 1 }}>
                    <BotonMui onClick={handleCloseScheduleModal} color="inherit" sx={{ textTransform: 'none', fontWeight: 600 }}>Cancelar</BotonMui>
                    <BotonMui
                        variant="contained" onClick={handleSaveSchedule}
                        sx={{
                            bgcolor: 'var(--accion)', fontWeight: 600, borderRadius: 2, px: 3, textTransform: 'none', boxShadow: 'none',
                            '&:hover': { bgcolor: 'var(--accion-hover)', boxShadow: '0 6px 16px rgba(15,23,42,0.22)' },
                        }}
                    >
                        Guardar
                    </BotonMui>
                </DialogActions>
            </Dialog>

            <ModalCajaExterna
                isOpen={isModalCajaExternaOpen}
                onClose={() => setIsModalCajaExternaOpen(false)}
                onSave={handleSaveExternalCaja}
            />

            <RoadRepairModal
                open={!!repairModalTrip}
                onClose={() => setRepairModalTrip(null)}
                onSuccess={() => setRepairModalTrip(null)}
                initialTrip={repairInitialTrip}
            />

            <InspectionModal
                open={!!inspectionModalTrip}
                onClose={() => setInspectionModalTrip(null)}
                onSuccess={() => setInspectionModalTrip(null)}
                initialTrip={inspectionInitialTrip}
            />

            <AlmostOverCajaModal
                open={almostOverModal.open}
                tripNumber={almostOverModal.tripNumber}
                countryCode={almostOverModal.countryCode}
                saving={savingCajaStatus}
                onCancel={handleCloseAlmostOverModal}
                onConfirm={handleConfirmCajaStatus}
            />

            {dialogoEncuesta}

            <HistorialDialog
                entidad={historialViaje ? ENTIDAD_HISTORIAL.VIAJE : null}
                id={historialViaje?.trip_id}
                titulo={`Viaje ${historialViaje?.trip_number || ''}`.trim()}
                onClose={() => setHistorialViaje(null)}
            />
        </div>
    );
};

export default TripAdmin;
