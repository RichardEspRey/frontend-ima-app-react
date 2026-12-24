import React, { useEffect, useState, useCallback } from "react";
import {
  Box, Paper, Typography, Grid, Chip, CircularProgress, Stack, TextField, InputAdornment, MenuItem 
} from "@/components/ui/piezas";
import { FilterList as FilterListIcon } from '../components/ui/iconos';
import Swal from '@/components/ui/dialogo';

import UnitCard from "../components/UnitCard";
import TankConfigModal from "../components/TankConfigModal";
import { CargaFallida } from '@/components/ui/cargaFallida';
import { usePaginacion } from '@/hooks/usePaginacion';
import { Paginacion } from '@/components/ui/paginacion';

const apiHost = import.meta.env.VITE_API_HOST;

export default function EstatusUnidades() {
    const [units, setUnits] = useState([]);
    const [loading, setLoading] = useState(true);
    const [fallo, setFallo] = useState(false);
    const [statusFilter, setStatusFilter] = useState('All'); 

    const [openModal, setOpenModal] = useState(false);
    const [selectedTruck, setSelectedTruck] = useState(null);

    const fetchDashboard = useCallback(async () => {
        setLoading(true);
        try {
            const fd = new FormData();
            fd.append('op', 'get_dashboard');
            const res = await fetch(`${apiHost}/estatus_unidades.php`, { method: 'POST', body: fd });
            const json = await res.json();
            if (json.status === 'success') {
                setUnits(json.data);
                setFallo(false);
            } else {
                console.error("Error data:", json);
                setFallo(true);
            }
        } catch (e) { console.error('Error al cargar el tablero de combustible:', e); setFallo(true); } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchDashboard();
    }, [fetchDashboard]);

    const handleUpdateTruck = async (truckId, currentFuel, capacity) => {
        try {
            const fd = new FormData();
            fd.append('op', 'update_config');
            fd.append('truck_id', truckId);
            fd.append('current_fuel', currentFuel);
            fd.append('tank_capacity', capacity);

            const res = await fetch(`${apiHost}/estatus_unidades.php`, { method: 'POST', body: fd });
            const json = await res.json();

            if (json.status === 'success') {
                setUnits(prev => prev.map(u => 
                    u.truck_id === truckId ? { ...u, current_fuel: Number(currentFuel), tank_capacity: Number(capacity) } : u
                ));
                const Toast = Swal.mixin({
                    toast: true, position: 'bottom-end', showConfirmButton: false, timer: 1500, timerProgressBar: true
                });
                Toast.fire({ icon: 'success', title: 'Actualizado' });
                return true; // Éxito
            }
        } catch (e) {
            Swal.fire('No se pudo actualizar', '', 'error');
        }
        return false;
    };

    const openConfig = (truck) => {
        setSelectedTruck(truck);
        setOpenModal(true);
    };

    const handleSaveConfig = async (truckId, currentFuel, newCapacity) => {
        await handleUpdateTruck(truckId, currentFuel, newCapacity);
    };

    const filteredUnits = units.filter(unit => {
        if (statusFilter === 'All') return true;
        if (statusFilter === 'Sin Viaje') return !unit.trip_number;
        return (unit.status || '').toLowerCase() === statusFilter.toLowerCase();
    });

    const paginas = usePaginacion(filteredUnits, { tamanos: [24, 48, 96], reiniciarCon: statusFilter });

    return (
        <Box>
            <Stack direction={{ xs: 'column', sm: 'row' }} alignItems="center" justifyContent="space-between" mb={3} spacing={2}>
                <Box>
                    <Stack direction="row" alignItems="center" spacing={2}>
                        <Typography variant="h4" fontWeight={600}>
                            Tablero de combustible
                        </Typography>
                        <Chip label="Tiempo real" color="success" size="small" variant="outlined" />
                    </Stack>
                </Box>

                <Box sx={{ minWidth: 200 }}>
                    <TextField
                        select
                        label="Filtrar por estatus"
                        size="small"
                        fullWidth
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        InputProps={{
                            startAdornment: (
                                <InputAdornment position="start">
                                    <FilterListIcon fontSize="small" />
                                </InputAdornment>
                            ),
                        }}
                    >
                        <MenuItem value="All">Todos</MenuItem>
                        <MenuItem value="In Transit">In Transit</MenuItem>
                        <MenuItem value="Up Coming">Up Coming</MenuItem>
                        <MenuItem value="Almost Over">Almost Over</MenuItem>
                        <MenuItem value="Completed">Completed</MenuItem>
                        <MenuItem value="Sin Viaje">Sin viaje asignado</MenuItem> 
                    </TextField>
                </Box>
            </Stack>

            {fallo && <CargaFallida que="las unidades" hayDatos={units.length > 0} cargando={loading} onReintentar={fetchDashboard} />}

            {loading ? (
                <Box display="flex" justifyContent="center" mt={5}>
                    <CircularProgress />
                    <Typography sx={{ml:2}}>Cargando unidades…</Typography>
                </Box>
            ) : (
                <Grid container spacing={3}>
                    {filteredUnits.length > 0 ? (
                        paginas.visibles.map(truck => (
                            <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }} key={truck.truck_id}>
                                <UnitCard 
                                    truck={truck} 
                                    onUpdate={handleUpdateTruck} 
                                    onConfig={openConfig} 
                                />
                            </Grid>
                        ))
                    ) : (
                        <Grid size={{ xs: 12 }}>
                            <Paper sx={{ p: 4, textAlign: 'center', bgcolor: 'var(--surface-3)' }}>
                                <Typography color="text.secondary">
                                    {fallo && units.length === 0 ? 'Sin datos por mostrar.' : statusFilter === 'All' ? 'No hay unidades con viaje activo.' : `No hay unidades con el estatus "${statusFilter}".`}
                                </Typography>
                            </Paper>
                        </Grid>
                    )}
                </Grid>
            )}
            {!loading && <Box mt={2}><Paginacion {...paginas.props} sinMarco /></Box>}

            {/* Modal de Configuración */}
            <TankConfigModal 
                open={openModal} 
                onClose={() => setOpenModal(false)}
                onSave={handleSaveConfig}
                truck={selectedTruck}
            />
        </Box>
    );
}