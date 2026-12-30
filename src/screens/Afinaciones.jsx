import React, { useEffect, useRef, useState, useCallback } from "react";
import { Box, Typography, Button, Stack } from "@/components/ui/piezas";
import { PantallaCargando } from '@/components/ui/cargando';
import { History as HistoryIcon, Speed as SpeedIcon } from '../components/ui/iconos';
import Swal from '@/components/ui/dialogo';
import { useNavigate } from "react-router-dom"; 

import { AfinacionesTable } from "../components/Afinaciones/AfinacionesTable";
import { PAGE_SHELL_SX, PAGE_OVERLINE_SX, PAGE_TITLE_SX, GHOST_BTN_SX } from "../styles/estilosTabla";
import { 
    ResetModal, ManualUpdateModal, LimitModal, 
    CorrectOdometerModal, HistoryModal, PhotoModal 
} from "../components/Afinaciones/AfinacionesModals";
import { mensajeDeError } from '../utils/errores';
import { nuevaClaveEnvio } from '../utils/claveEnvio';
import { CargaFallida } from '@/components/ui/cargaFallida';

import { puedeVerRuta } from '../utils/accesoRutas';
import { esAdmin } from '../utils/bajaUsuarios';
import { useAuthStore } from '../store/useAuthStore';

const apiHost = import.meta.env.VITE_API_HOST;

export default function Afinaciones() {
  const navigate = useNavigate();
  const { user, userPermissions } = useAuthStore();
  const veAutonomias = puedeVerRuta('/autonomia', { esAdmin: esAdmin(user), permisos: userPermissions });
  const [trucksStatus, setTrucksStatus] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fallo, setFallo] = useState(false);
  const [saving, setSaving] = useState(false);
  
  const [modalConfig, setModalConfig] = useState({ type: null, truck: null });

  const closeModal = () => !saving && setModalConfig({ type: null, truck: null });
  const claveEnvio = useRef('');
  const openModal = (type, truck) => {
    claveEnvio.current = nuevaClaveEnvio();
    setModalConfig({ type, truck });
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const fdStatus = new FormData();
      fdStatus.append('op', 'get_maintenance_status');
      const resStatus = await fetch(`${apiHost}/afinaciones.php`, { method: 'POST', body: fdStatus });
      const jsonStatus = await resStatus.json();
      if (jsonStatus.status === 'success') {
        setTrucksStatus(jsonStatus.data);
        setFallo(false);
      } else setFallo(true);
    } catch (err) { console.error('Error al cargar las afinaciones:', err); setFallo(true); } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // --- MANEJADORES DE API ---
  const handleApiRequest = async (op, dataPayload, successMessage) => {
    setSaving(true);
    try {
        const fd = new FormData();
        fd.append('op', op);
        Object.entries(dataPayload).forEach(([k, v]) => fd.append(k, v));

        const res = await fetch(`${apiHost}/afinaciones.php`, { method: 'POST', body: fd });
        const json = await res.json();

        if (json.status === 'success') {
            Swal.fire('Cambios guardados', successMessage, 'success');
            closeModal();
            fetchData();
        } else {
            Swal.fire('No se pudo completar la operación', json.message, 'error');
        }
    } catch (e) {
        Swal.fire('No se pudo completar la operación', mensajeDeError(e), 'error');
    } finally {
        setSaving(false);
    }
  };

  const onConfirmReset = (oilPercentage) => {
      if (!oilPercentage || isNaN(oilPercentage) || oilPercentage < 0 || oilPercentage > 100) return Swal.fire('Ingresa un porcentaje de 0 a 100', '', 'warning');
      handleApiRequest('reset_counter', { truck_id: modalConfig.truck.truck_id, millas_acumuladas: modalConfig.truck.millas_acumuladas, porcentaje_aceite: oilPercentage, clave_envio: claveEnvio.current }, 'El contador se ha reiniciado.');
  };

  const onConfirmManual = (manualMiles) => {
      if (manualMiles === '' || isNaN(manualMiles) || manualMiles < 0) return Swal.fire('Ingresa un millaje válido', '', 'warning');
      handleApiRequest('update_manual_mileage', { truck_id: modalConfig.truck.truck_id, nuevo_total: manualMiles }, 'Millas actualizadas.');
  };

  const onConfirmLimit = (newLimit) => {
      if (!newLimit || isNaN(newLimit) || newLimit <= 0) return Swal.fire('Ingresa un límite válido mayor a 0', '', 'warning');
      handleApiRequest('update_limit', { truck_id: modalConfig.truck.truck_id, nuevo_limite: newLimit }, 'Nuevo límite establecido.');
  };

  const onConfirmCorrection = (correctMiles) => {
      if (!correctMiles || isNaN(correctMiles) || correctMiles < 0) return Swal.fire('Ingresa un odómetro válido', '', 'warning');
      if (!modalConfig.truck.id_diesel) return Swal.fire('Sin registros para este camión', '', 'info');
      handleApiRequest('correct_odometer', { diesel_id: modalConfig.truck.id_diesel, nuevo_odometro: correctMiles }, 'Odómetro corregido.');
  };

  if (loading && trucksStatus.length === 0) return <PantallaCargando />;

  return (
    <Box sx={PAGE_SHELL_SX}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-end" mb={4} flexWrap="wrap" gap={2}>
        <Box>
          <Typography variant="overline" sx={PAGE_OVERLINE_SX}>Mantenimientos</Typography>
          <Typography variant="h4" component="h1" fontWeight={650} color="var(--fg)" letterSpacing="-0.02em" sx={PAGE_TITLE_SX}>
            Preventivos
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          {veAutonomias && (
            <Button variant="outlined" startIcon={<SpeedIcon />} onClick={() => navigate('/autonomia')} sx={GHOST_BTN_SX}>
              Autonomías
            </Button>
          )}
          <Button variant="outlined" startIcon={<HistoryIcon />} onClick={() => navigate('/registros-afinaciones')} sx={GHOST_BTN_SX}>
            Ver historial
          </Button>
        </Stack>
      </Stack>

      {fallo && <CargaFallida que="las afinaciones" hayDatos={trucksStatus.length > 0} cargando={loading} onReintentar={fetchData} />}

      <AfinacionesTable trucksStatus={trucksStatus} fallo={fallo} onOpenModal={openModal} />

      <ResetModal open={modalConfig.type === 'reset'} onClose={closeModal} onConfirm={onConfirmReset} saving={saving} truck={modalConfig.truck} />

      <ManualUpdateModal open={modalConfig.type === 'manual'} onClose={closeModal} onConfirm={onConfirmManual} saving={saving} truck={modalConfig.truck} />

      <LimitModal open={modalConfig.type === 'limit'} onClose={closeModal} onConfirm={onConfirmLimit} saving={saving} truck={modalConfig.truck} />
      
      <CorrectOdometerModal open={modalConfig.type === 'correct'} onClose={closeModal} onConfirm={onConfirmCorrection} saving={saving} truck={modalConfig.truck} />
      
      <HistoryModal 
          open={modalConfig.type === 'history'} 
          onClose={closeModal} 
          truck={modalConfig.truck} 
          onOpenPhoto={(url) => openModal('photo', url)} // En este caso le pasamos la URL como data
          onOpenCorrect={(truckData) => openModal('correct', truckData)} 
      />
      <PhotoModal open={modalConfig.type === 'photo'} onClose={closeModal} photoUrl={modalConfig.type === 'photo' ? modalConfig.truck : null} />

    </Box>
  );
}