import React, { useEffect, useRef, useState, useCallback } from "react";
import { Box, Button, Stack } from "../../shared/ui/piezas";
import { History as HistoryIcon, Speed as SpeedIcon } from "../../shared/ui/iconos";
import { useNavigate } from "react-router-dom"; 

import { AfinacionesTable } from "../../features/afinaciones/ui/AfinacionesTable";
import { 
    ResetModal, ManualUpdateModal, LimitModal, 
    CorrectOdometerModal, HistoryModal, PhotoModal 
} from "../../features/afinaciones/ui/AfinacionesModals";
import { AvisoCarga, GHOST_BTN_SX, PAGE_SHELL_SX, PageHeader, PantallaEsqueleto, notify } from "../../shared/ui";
import { PERMISOS, usePermisos } from "../../shared/auth";
import { mensajeDeError } from '../../shared/api'
import { nuevaClaveEnvio } from '../../shared/lib/claveEnvio';
import {
  actualizarLimite, corregirMillas, corregirOdometro, obtenerAfinaciones, registrarAfinacion,
} from '../../entities/tuning'

/**
 * Preventivos: el estado de afinación de la flota. Desde aquí se abren las autonomías.
 *
 * Muestra cuántas millas lleva cada camión desde su última afinación y permite
 * registrarla, cambiar el límite de millas o corregir una lectura de odómetro
 * mal capturada.
 *
 * @returns {object} La pantalla.
 */
export default function AfinacionesPage() {
  const navigate = useNavigate();
  const { can } = usePermisos();
  const [trucksStatus, setTrucksStatus] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fallo, setFallo] = useState(null);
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
      setTrucksStatus(await obtenerAfinaciones());
      setFallo(null);
    } catch (err) { console.error('No se pudieron cargar las afinaciones:', err); setFallo(err) } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const guardar = async (operacion, successMessage) => {
    setSaving(true);
    try {
        await operacion();
        notify.exito(successMessage);
        closeModal();
        fetchData();
    } catch (e) {
        notify.error(mensajeDeError(e));
    } finally {
        setSaving(false);
    }
  };

  const onConfirmReset = (oilPercentage) => {
      if (!oilPercentage || isNaN(oilPercentage) || oilPercentage < 0 || oilPercentage > 100) return notify.aviso('Ingresa un porcentaje de 0 a 100');
      guardar(() => registrarAfinacion({ truckId: modalConfig.truck.truck_id, millasAcumuladas: modalConfig.truck.millas_acumuladas, porcentajeAceite: oilPercentage, claveEnvio: claveEnvio.current }), 'El contador se ha reiniciado.');
  };

  const onConfirmManual = (manualMiles) => {
      if (manualMiles === '' || isNaN(manualMiles) || manualMiles < 0) return notify.aviso('Ingresa un millaje válido');
      guardar(() => corregirMillas({ truckId: modalConfig.truck.truck_id, millas: manualMiles }), 'Millas actualizadas.');
  };

  const onConfirmLimit = (newLimit) => {
      if (!newLimit || isNaN(newLimit) || newLimit <= 0) return notify.aviso('Ingresa un límite válido mayor a 0');
      guardar(() => actualizarLimite({ truckId: modalConfig.truck.truck_id, limite: newLimit }), 'Nuevo límite establecido.');
  };

  const onConfirmCorrection = (correctMiles) => {
      if (!correctMiles || isNaN(correctMiles) || correctMiles < 0) return notify.aviso('Ingresa un odómetro válido');
      if (!modalConfig.truck.id_diesel) return notify.aviso('Sin registros para este camión');
      guardar(() => corregirOdometro({ dieselId: modalConfig.truck.id_diesel, odometro: correctMiles }), 'Odómetro corregido.');
  };

  if (loading && trucksStatus.length === 0) return <PantallaEsqueleto />;

  return (
    <Box sx={PAGE_SHELL_SX}>
      <PageHeader
        titulo="Preventivos"
        acciones={
          <Stack direction="row" spacing={1}>
            {can(PERMISOS.MANT_AUTONOMIAS) && (
              <Button variant="outlined" startIcon={<SpeedIcon />} onClick={() => navigate('/autonomia')} sx={GHOST_BTN_SX}>
                Autonomías
              </Button>
            )}
            <Button variant="outlined" startIcon={<HistoryIcon />} onClick={() => navigate('/registros-afinaciones')} sx={GHOST_BTN_SX}>
              Ver historial
            </Button>
          </Stack>
        }
      />

      <AvisoCarga error={fallo} que="las afinaciones" hayDatos={trucksStatus.length > 0} onReintentar={fetchData} />

      {!(fallo && trucksStatus.length === 0) && <AfinacionesTable trucksStatus={trucksStatus} onOpenModal={openModal} />}

      <ResetModal open={modalConfig.type === 'reset'} onClose={closeModal} onConfirm={onConfirmReset} saving={saving} truck={modalConfig.truck} />

      <ManualUpdateModal open={modalConfig.type === 'manual'} onClose={closeModal} onConfirm={onConfirmManual} saving={saving} truck={modalConfig.truck} />

      <LimitModal open={modalConfig.type === 'limit'} onClose={closeModal} onConfirm={onConfirmLimit} saving={saving} truck={modalConfig.truck} />
      
      <CorrectOdometerModal open={modalConfig.type === 'correct'} onClose={closeModal} onConfirm={onConfirmCorrection} saving={saving} truck={modalConfig.truck} />
      
      <HistoryModal 
          open={modalConfig.type === 'history'} 
          onClose={closeModal} 
          truck={modalConfig.truck} 
          onOpenPhoto={(url) => openModal('photo', url)}
          onOpenCorrect={(truckData) => openModal('correct', truckData)} 
      />
      <PhotoModal open={modalConfig.type === 'photo'} onClose={closeModal} photoUrl={modalConfig.type === 'photo' ? modalConfig.truck : null} />

    </Box>
  );
}