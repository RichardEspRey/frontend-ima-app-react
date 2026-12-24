import React, { useEffect, useState, useCallback } from "react";
import {
  Box, Typography, Paper, TextField, Stack, Tabs, Tab, MenuItem,
  Checkbox, FormControlLabel, Container, Grid, Divider, Alert,
  Button, IconButton
} from "@/components/ui/piezas";

// Iconos
import {
  LocalShipping as LocalShippingIcon, Language as LanguageIcon, CalendarToday as CalendarTodayIcon,
  Numbers as NumbersIcon, Group as GroupIcon, ArrowBack as ArrowBackIcon, Close as CloseIcon,
} from '../../components/ui/iconos';

import { useNavigate, useLocation } from "react-router-dom";
import Swal from '@/components/ui/dialogo';

// Componentes Hijos
import TripFormUSA from "../../components/TripFormUSA";
import TripFormMX from "../../components/TripFormMX";
import BorderCrossingFormNew2 from "../../components/BorderCrossingFormNew2";
import useFetchCompanies from "../../hooks/useFetchCompanies";
import useFetchWarehouses from "../../hooks/useFetchWarehouses";
import { avisarFallo } from '../../utils/avisarFallo';
import { guardarUltimo, leerUltimo } from '@/utils/recientes';

const CrearViaje = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const apiHost = import.meta.env.VITE_API_HOST;
  const currentYear = new Date().getFullYear();

  // Viaje programado que se está "aprobando" (viene del tab Programación de Viajes)
  const [presetTrip, setPresetTrip] = useState(location.state?.presetTrip || null);

  // Catálogos usados para resolver company_id / warehouse_id del preset por nombre,
  // ya que la fila de programación no siempre trae el id (solo nombre_compania/destino).
  const { activeCompanies } = useFetchCompanies();
  const { activeWarehouses } = useFetchWarehouses();

  const resolvedCompanyId = presetTrip ? (
    activeCompanies.find(c => String(c.company_id) === String(presetTrip.company_id))?.company_id
    ?? activeCompanies.find(c => c.nombre_compania === presetTrip.nombre_compania)?.company_id
    ?? null
  ) : null;

  const resolvedWarehouseId = presetTrip ? (
    activeWarehouses.find(w => String(w.warehouse_id) === String(presetTrip.warehouse_id))?.warehouse_id
    ?? activeWarehouses.find(w => w.nombre_almacen === presetTrip.nombre_almacen)?.warehouse_id
    ?? null
  ) : null;

  const initialFormDataOverrides = presetTrip ? {
    driver_id: presetTrip.driver_id ? String(presetTrip.driver_id) : '',
    driver_nombre: presetTrip.driver_nombre || '',
    truck_id: presetTrip.truck_id ? String(presetTrip.truck_id) : '',
    truck_unidad: presetTrip.truck_unidad || '',
    caja_id: !presetTrip.caja_externa_id && presetTrip.caja_id ? String(presetTrip.caja_id) : '',
    caja_no_caja: !presetTrip.caja_externa_id ? (presetTrip.caja_numero || '') : '',
    caja_externa_id: presetTrip.caja_externa_id ? String(presetTrip.caja_externa_id) : '',
    caja_externa_no_caja: presetTrip.caja_externa_id ? (presetTrip.caja_externa_numero || '') : '',
  } : undefined;

  const initialStageOverrides = presetTrip ? {
    company_id: resolvedCompanyId,
    destination: presetTrip.destino || '',
    warehouse_destination_id: resolvedWarehouseId,
    loading_date: presetTrip.salida ? new Date(presetTrip.salida) : new Date(),
  } : undefined;

  // Estados base
  const [pais, setPais] = useState(() => (presetTrip ? "" : leerUltimo("pais_viaje", ["MX", "US"]) ?? ""));
  const [paisSugerido, setPaisSugerido] = useState(Boolean(pais));
  const [anio, setAnio] = useState(currentYear);
  const [tripNumber, setTripNumber] = useState("");
  
  const [teams, setTeams] = useState([]);
  const [selectedTeam, setSelectedTeam] = useState("");

  // Transnacional
  const [viajeTransnacional, setViajeTransnacional] = useState(false);
  const [isContinuation, setIsContinuation] = useState(false);
  const [transnationalTrips, setTransnationalTrips] = useState([]);
  const [selectedTransnational, setSelectedTransnational] = useState("");
  const [movementNumber, setMovementNumber] = useState("");

  // Tabs (0: Cruce, 1: Normal)
  const [activeForm, setActiveForm] = useState(0);
  const [formKey, setFormKey] = useState(1);

  const tripYear2Digits = anio.toString().slice(-2);
  const oppositeCountry = pais === "MX" ? "US" : pais === "US" ? "MX" : "";

  useEffect(() => {
    if (pais === "MX") setActiveForm(0);
    else if (pais === "US" && presetTrip) setActiveForm(1);
  }, [pais, presetTrip]);

  useEffect(() => {
    const fd = new FormData();
    fd.append("op", "get_teams");
    fetch(`${apiHost}/teams.php`, { method: "POST", body: fd })
      .then((res) => res.json())
      .then((data) => {
        if (data.status === "success") setTeams(data.data);
      })
      .catch((err) => avisarFallo('No se pudieron cargar los equipos', err));
  }, [apiHost]);

  // Obtener siguiente número de viaje
  useEffect(() => {
    if (!pais || !anio) return;
    const formData = new FormData();
    formData.append("op", "get_next_trip_number");
    formData.append("country_code", pais);
    formData.append("trip_year", tripYear2Digits);

    fetch(`${apiHost}/new_tripsv2.php`, { method: "POST", body: formData })
      .then((res) => res.json())
      .then((data) => {
        setTripNumber(data.status === "success" ? data.next_trip_number : "");
      })
      .catch(() => setTripNumber(""));
  }, [apiHost, pais, anio, tripYear2Digits, formKey]);

  // Obtener viajes transnacionales
  useEffect(() => {
    if (!viajeTransnacional || !isContinuation || !oppositeCountry || !anio) return;
    const formData = new FormData();
    formData.append("op", "get_transnational_trips");
    formData.append("country_code", oppositeCountry);
    formData.append("trip_year", tripYear2Digits);

    fetch(`${apiHost}/new_tripsv2.php`, { method: "POST", body: formData })
      .then((res) => res.json())
      .then((data) => {
        setTransnationalTrips(data.status === "success" ? data.data || [] : []);
      })
      .catch(() => setTransnationalTrips([]));
  }, [apiHost, viajeTransnacional, isContinuation, oppositeCountry, anio, tripYear2Digits]);

  const handleFormSuccess = useCallback(async () => {
    if (presetTrip?.id) {
      try {
        const fd = new FormData();
        fd.append("op", "delete");
        fd.append("id", presetTrip.id);
        const res = await fetch(`${apiHost}/Programacion_viajes.php`, { method: "POST", body: fd });
        const result = await res.json().catch(() => ({}));
        if (!(res.ok && result.status === "success")) {
          Swal.fire("Viaje creado; la programación no se eliminó", "Elimínala en la pestaña Programación de Viajes.", "warning");
        }
      } catch {
        Swal.fire("Viaje creado; la programación no se eliminó", "Elimínala en la pestaña Programación de Viajes.", "warning");
      }
      setPresetTrip(null);
    }

    guardarUltimo("pais_viaje", pais);
    setTripNumber("");
    setViajeTransnacional(false);
    setIsContinuation(false);
    setSelectedTransnational("");
    setMovementNumber("");
    setSelectedTeam("");
    setFormKey((prev) => prev + 1);
  }, [presetTrip, apiHost, pais]);

  const handleTransnationalChange = (e) => {
    const checked = e.target.checked;
    setViajeTransnacional(checked);
    if (!checked) {
      setIsContinuation(false);
      setSelectedTransnational("");
      setMovementNumber("");
      setTransnationalTrips([]);
    }
  };

  const handleContinuationChange = (e) => {
    const checked = e.target.checked;
    setIsContinuation(checked);
    if (!checked) setSelectedTransnational("");
  };

  const handleTransnationalTripChange = (e) => {
    const value = e.target.value;
    setSelectedTransnational(value);

    const selectedTrip = transnationalTrips.find(
      (t) => (t.transnational_number ?? t.trip_number) === value
    );

    if (selectedTrip && selectedTrip.movement_number != null) {
      setMovementNumber(String(Number(selectedTrip.movement_number) + 1));
    } else {
      setMovementNumber("");
    }
  };

  return (
    <Container maxWidth={false} disableGutters sx={{ pb: 4 }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} sx={{ mb: 4 }} spacing={2}>
        <Box>
          <Typography variant="h4" component="h1" color="text.primary" gutterBottom>
            Crear nuevo viaje
          </Typography>
        </Box>
        <Button 
            variant="outlined" 
            startIcon={<ArrowBackIcon />} 
            onClick={() => navigate('/admin-trips')}
            sx={{ fontWeight: 600, bgcolor: 'var(--surface)', borderColor: 'var(--line-strong)', color: 'var(--fg-muted)' }}
        >
            Volver a viajes
        </Button>
      </Stack>

      {presetTrip && (
        <Alert
          severity="info"
          sx={{ mb: 3 }}
          action={
            <IconButton aria-label="Cerrar" size="small" onClick={() => setPresetTrip(null)}>
              <CloseIcon fontSize="small" />
            </IconButton>
          }
        >
          Datos precargados desde la programación de viaje: <strong>{presetTrip.nombre_compania}</strong>
          {presetTrip.destino ? ` → ${presetTrip.destino}` : ''}
          {presetTrip.salida ? ` — salida ${presetTrip.salida}` : ''}. Selecciona el país y confirma el resto de los datos.
        </Alert>
      )}

      {/* Panel de Configuración */}
      <Paper variant="outlined" sx={{ p: 3, mb: 4, borderRadius: '8px' }}>
        <Typography variant="h6" fontWeight={600} gutterBottom sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <LocalShippingIcon color="primary" /> Configuración general
        </Typography>
        <Divider sx={{ mb: 3 }} />

        <Grid container spacing={3} alignItems="flex-start">
          
          <Grid size={{ xs: 12, md: 3 }}>
            <TextField select label="País base" value={pais} onChange={(e) => { setPais(e.target.value); setPaisSugerido(false); }} helperText={paisSugerido ? "El mismo de tu último viaje. Cámbialo si no corresponde." : undefined} fullWidth size="small" InputProps={{ startAdornment: <LanguageIcon fontSize="small" sx={{ mr: 1 }} /> }}>
              <MenuItem value="MX">México (MX)</MenuItem>
              <MenuItem value="US">Estados Unidos (US)</MenuItem>
            </TextField>
          </Grid>

          <Grid size={{ xs: 12, md: 2 }}>
            <TextField label="Año" type="number" value={anio} onChange={(e) => setAnio(Number(e.target.value))} fullWidth size="small" InputProps={{ startAdornment: <CalendarTodayIcon fontSize="small" sx={{ mr: 1 }} /> }} />
          </Grid>

          <Grid size={{ xs: 12, md: 4 }}>
            <TextField label="Trip Number" value={tripNumber} fullWidth size="small" disabled helperText={pais && tripNumber ? `ID final: ${pais}${tripYear2Digits}-${tripNumber}` : "Selecciona país y año"} InputProps={{ startAdornment: <NumbersIcon fontSize="small" sx={{ mr: 1 }} /> }} />
          </Grid>

          <Grid size={{ xs: 12, md: 3 }}>
            <TextField select label="Asignar a equipo" value={selectedTeam} onChange={(e) => setSelectedTeam(e.target.value)} fullWidth size="small" sx={{ minWidth: '150px' }} InputProps={{ startAdornment: <GroupIcon fontSize="small" sx={{ mr: 1 }} /> }}>
              <MenuItem value=""><em>Visible para todos</em></MenuItem>
              {teams.map((t) => (
                <MenuItem key={t.team_id} value={t.team_id}>{t.name}</MenuItem>
              ))}
            </TextField>
          </Grid>

          {/* ====== TRANSNACIONAL ====== */}
          <Grid size={{ xs: 12 }}>
            <Paper variant="outlined" sx={{ p: 2, bgcolor: "var(--surface-2)", borderRadius: 2 }}>
              <Stack spacing={1}>
                <FormControlLabel control={<Checkbox checked={viajeTransnacional} onChange={handleTransnationalChange} />} label="Viaje transnacional" />
                {viajeTransnacional && (
                  <Box sx={{ pl: 3 }}>
                    <FormControlLabel control={<Checkbox checked={isContinuation} onChange={handleContinuationChange} size="small" />} label={`Continuación (${oppositeCountry})`} />
                    {isContinuation && (
                      <TextField select label={`Vincular con viaje ${oppositeCountry}`} value={selectedTransnational} onChange={handleTransnationalTripChange} fullWidth size="small" margin="dense">
                        <MenuItem value="">Seleccionar</MenuItem>
                        {transnationalTrips.map((t) => (
                          <MenuItem key={t.transnational_number ?? t.trip_id ?? `${t.trip_number}-${t.trip_year}`} value={t.transnational_number ?? t.trip_number}>
                            {t.trip_number && t.country_code && t.transnational_number ? `${t.trip_number}-${t.country_code}-${t.transnational_number}T${t.movement_number}-${t.trip_year}` : (t.trip_number ?? "Viaje")}
                          </MenuItem>
                        ))}
                      </TextField>
                    )}
                    <TextField label="Movimiento" value={movementNumber} onChange={(e) => setMovementNumber(e.target.value)} fullWidth size="small" margin="dense" placeholder="Opcional" />
                  </Box>
                )}
              </Stack>
            </Paper>
          </Grid>
        </Grid>
      </Paper>

      {/* Tabs */}
      <Paper sx={{ mb: 3 }}>
        <Tabs value={activeForm} onChange={(e, val) => setActiveForm(val)}>
          {pais === "US" && <Tab label="Cruce fronterizo (Transfer)" />}
          <Tab label="Viaje normal (carretera)" />
        </Tabs>
      </Paper>

      {/* Formularios */}
      <Box>
        {!pais && <Alert severity="info">Selecciona un país para comenzar.</Alert>}
        
        {pais === "US" && activeForm === 0 && (
          <BorderCrossingFormNew2
            key={`bc-${formKey}`}
            teamId={selectedTeam} 
            tripNumber={tripNumber}
            countryCode={pais}
            tripYear={anio}
            isTransnational={viajeTransnacional}
            isContinuation={isContinuation}
            transnationalNumber={selectedTransnational}
            movementNumber={movementNumber}
            onSuccess={handleFormSuccess}
          />
        )}

        {pais && ((pais === "US" && activeForm === 1) || (pais === "MX" && activeForm === 0)) && (
          pais === "MX" ? (
            <TripFormMX
              key={`tn-${formKey}`}
              teamId={selectedTeam}
              tripNumber={tripNumber}
              countryCode={pais}
              tripYear={anio}
              isTransnational={viajeTransnacional}
              isContinuation={isContinuation}
              transnationalNumber={selectedTransnational}
              movementNumber={movementNumber}
              onSuccess={handleFormSuccess}
              initialFormDataOverrides={initialFormDataOverrides}
              initialStageOverrides={initialStageOverrides}
            />
          ) : (
            <TripFormUSA
              key={`tn-${formKey}`}
              teamId={selectedTeam}
              tripNumber={tripNumber}
              countryCode={pais}
              tripYear={anio}
              isTransnational={viajeTransnacional}
              isContinuation={isContinuation}
              transnationalNumber={selectedTransnational}
              movementNumber={movementNumber}
              onSuccess={handleFormSuccess}
              initialFormDataOverrides={initialFormDataOverrides}
              initialStageOverrides={initialStageOverrides}
            />
          )
        )}
      </Box>
    </Container>
  );
};

export default CrearViaje;