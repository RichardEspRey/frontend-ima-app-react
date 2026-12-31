import React, { useRef, useState, useMemo } from 'react';
import { Box, Typography, TextField, Button, Stack, Paper } from '@/components/ui/piezas';
import { PantallaCargando } from '@/components/ui/cargando';

import { Add as AddIcon, Settings as SettingsIcon, ViewColumn as ViewColumnIcon } from '../components/ui/iconos';
import { comprobarGuardado } from '../utils/comprobarGuardado';
import Swal from '@/components/ui/dialogo';

import TruckTable from '../components/TruckAdmin/TruckTable';
import ColumnConfigModal from '../components/TruckAdmin/ColumnConfigModal';
import RequirementConfigModal from '../components/TruckAdmin/RequirementConfigModal';
import TruckMasterFormModal from '../components/TruckAdmin/TruckMasterFormModal';

import { useAuthStore } from '../store/useAuthStore';
import { mensajeDeError } from '../utils/errores';
import { nuevaClaveEnvio } from '../utils/claveEnvio';
import { CampoBusqueda } from '@/components/ui/campoBusqueda';
import { CargaFallida } from '@/components/ui/cargaFallida';
import { useListaGuardada } from '@/hooks/useListaGuardada';

const apiHost = import.meta.env.VITE_API_HOST;
const API_ENDPOINT = 'trucks_v2.php';
const SIN_CAMIONES = [];
const SIN_REQUISITOS = [];

const pedirCamiones = async () => {
  const fd = new FormData();
  fd.append('op', 'getInitData');
  const res = await fetch(`${apiHost}/${API_ENDPOINT}`, { method: 'POST', body: fd });
  const data = await res.json();
  if (data.status !== 'success') throw new Error(data.message || 'No se pudieron cargar los camiones.');
  return { requisitos: data.requisitos || [], trucks: data.trucks || [] };
};

const TruckAdmin = () => {
  // Estados Globales
  const [guardando, setGuardando] = useState(false);
  
  // Búsquedas
  const [searchUnidad, setSearchUnidad] = useState('');
  const [searchPlaca, setSearchPlaca] = useState('');

  // Paginación y Vista
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Modales
  const [openConfigModal, setOpenConfigModal] = useState(false);
  const [openTruckModal, setOpenTruckModal] = useState(false);
  const claveEnvio = useRef('');
  const [openColumnModal, setOpenColumnModal] = useState(false); 
  
  // Datos
  const [newField, setNewField] = useState({ label: '', categoria: 'USA', tipo: 'file', tiene_vencimiento: true });
  const [truckData, setTruckData] = useState({});
  const [truckDocs, setTruckDocs] = useState({});

  const { user } = useAuthStore();
  const isAdmin = user?.tipo_usuario?.toLowerCase() === 'admin';
  
  const {
    datos, cargando: loading, error, recargar: fetchData, ajustar,
  } = useListaGuardada(`camiones-${user?.id ?? ''}`, pedirCamiones);
  const trucks = datos?.trucks ?? SIN_CAMIONES;
  const configFields = datos?.requisitos ?? SIN_REQUISITOS;
  const fallo = Boolean(error);

  // ==========================================
  // CONTROLADORES LÓGICOS
  // ==========================================
  const toggleColumnVisibility = async (key_name) => {
      if (!isAdmin) return;
      const target = configFields.find(f => f.key_name === key_name);
      if (!target) return;
      const nextOculto = Number(target.oculto_en_tabla) ? 0 : 1;

      const fd = new FormData();
      fd.append('op', 'updateColumnVisibility');
      fd.append('key_name', key_name);
      fd.append('oculto_en_tabla', nextOculto);
      if (user?.tipo_usuario) fd.append('user_type', user.tipo_usuario);

      try {
          const res = await fetch(`${apiHost}/${API_ENDPOINT}`, { method: 'POST', body: fd });
          const result = await res.json();
          if (result.status !== 'success') throw new Error(result.message || 'No se pudo actualizar la columna.');
          ajustar(previos => previos && {
              ...previos,
              requisitos: previos.requisitos.map(f => f.key_name === key_name ? { ...f, oculto_en_tabla: nextOculto } : f),
          });
          fetchData();
      } catch (e) {
          Swal.fire('No se pudo completar la operación', mensajeDeError(e), 'error');
      }
  };

  const handleCreateField = async () => {
      if (!newField.label) return Swal.fire('Oops', 'Asigna un nombre al requisito', 'warning');
      const fd = new FormData();
      fd.append('op', 'addConfig');
      Object.keys(newField).forEach(k => fd.append(k, k === 'tiene_vencimiento' ? (newField[k] ? 1 : 0) : newField[k]));
      
      try {
          await comprobarGuardado(await fetch(`${apiHost}/${API_ENDPOINT}`, { method: 'POST', body: fd }));
          setOpenConfigModal(false);
          setNewField({ label: '', categoria: 'USA', tipo: 'file', tiene_vencimiento: true });
          fetchData();
          Swal.fire({ toast: true, position: 'bottom-end', icon: 'success', title: 'Requisito creado', showConfirmButton: false, timer: 2000 });
      } catch (e) { Swal.fire('No se guardó', mensajeDeError(e), 'error'); }
  };

  const handleDeleteField = async (key_name, label) => {
      const { isConfirmed } = await Swal.fire({ title: `¿Eliminar "${label}"?`, text: 'Dejará de mostrarse en la tabla. Los datos capturados se conservan.', icon: 'warning', showCancelButton: true, confirmButtonText: 'Eliminar', confirmButtonColor: '#c62828', cancelButtonText: 'Cancelar' });
      if (!isConfirmed) return;
      const fd = new FormData(); fd.append('op', 'deleteConfig'); fd.append('key_name', key_name);
      try {
          await comprobarGuardado(await fetch(`${apiHost}/${API_ENDPOINT}`, { method: 'POST', body: fd }));
          fetchData();
      } catch (e) { Swal.fire('No se eliminó', mensajeDeError(e), 'error'); }
  };

  const openTruckEditor = (truck = null) => {
      if (truck) { setTruckData({ ...truck }); setTruckDocs({}); } 
      else { setTruckData({ unidad: '', placa_mex: '', placa_eua: '', modelo: '', marca: '', numero_vin: '', tag: '', docs: {} }); setTruckDocs({}); }
      claveEnvio.current = nuevaClaveEnvio();
      setOpenTruckModal(true);
  };

  const handleSaveTruck = async () => {
      if (!truckData.unidad) return Swal.fire('Falta la unidad', 'El número es obligatorio.', 'warning');
      setGuardando(true);

      const fd = new FormData(); fd.append('op', 'saveTruck');
      if (!truckData.truck_id) fd.append('clave_envio', claveEnvio.current);
      ['truck_id', 'unidad', 'placa_mex', 'placa_eua', 'modelo', 'marca', 'numero_vin', 'tag'].forEach(k => { if (truckData[k]) fd.append(k, truckData[k]); });

      configFields.forEach(req => {
          const k = req.key_name; const val = truckData.docs?.[k]; 
          if (req.tipo === 'text' && val?.valor_texto !== undefined) fd.append(`text_${k}`, val.valor_texto);
          if (req.tipo === 'file') {
              if (val?.fecha_vencimiento) fd.append(`date_${k}`, val.fecha_vencimiento.split('T')[0]);
              if (truckDocs[k]) fd.append(`file_${k}`, truckDocs[k]); 
          }
      });

      try {
          await comprobarGuardado(await fetch(`${apiHost}/${API_ENDPOINT}`, { method: 'POST', body: fd }));
          setOpenTruckModal(false); fetchData();
          Swal.fire('Camión actualizado', '', 'success');
      } catch(e) { Swal.fire('No se guardó', mensajeDeError(e), 'error');
      } finally { setGuardando(false); }
  };

  const deleteTruck = async (truck_id) => {
      const { isConfirmed } = await Swal.fire({ title: '¿Eliminar camión?', icon: 'warning', showCancelButton: true, confirmButtonText: 'Eliminar', confirmButtonColor: '#c62828', cancelButtonText: 'Cancelar' });
      if (!isConfirmed) return;
      const fd = new FormData(); fd.append('op', 'deleteTruck'); fd.append('truck_id', truck_id);
      try {
          await comprobarGuardado(await fetch(`${apiHost}/${API_ENDPOINT}`, { method: 'POST', body: fd }));
          fetchData();
      } catch (e) { Swal.fire('No se eliminó', mensajeDeError(e), 'error'); }
  };

  // ==========================================
  // FILTROS EN MEMORIA
  // ==========================================
  const filteredTrucks = useMemo(() => {
    return trucks.filter(t => {
        const matchUnidad = !searchUnidad || String(t.unidad || '').toLowerCase().includes(searchUnidad.toLowerCase());
        const matchPlaca = !searchPlaca || String(t.placa_mex || '').toLowerCase().includes(searchPlaca.toLowerCase()) || String(t.placa_eua || '').toLowerCase().includes(searchPlaca.toLowerCase());
        return matchUnidad && matchPlaca;
    });
  }, [trucks, searchUnidad, searchPlaca]);

  const categories = [...new Set(configFields.map(f => f.categoria))];
  const visibleConfigFields = configFields.filter(req => !Number(req.oculto_en_tabla));

  if (loading && trucks.length === 0) return <PantallaCargando />;

  return (
    <Box sx={{ p: 0 }}>
      <style>{`.swal2-container { z-index: 2000 !important; }`}</style>

      {/* HEADER */}
      <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', md: 'center' }} mb={4} spacing={2}>
        <Box>
            <Typography variant="h4" component="h1" fontWeight={650} color="var(--fg)" letterSpacing="-0.02em">Administrador de camiones</Typography>
        </Box>
        <Stack direction="row" spacing={2}>
            {isAdmin && (
                <>
                    <Button variant="outlined" color="inherit" startIcon={<ViewColumnIcon />} onClick={() => setOpenColumnModal(true)}>
                        Columnas
                    </Button>
                    <Button variant="outlined" color="inherit" startIcon={<SettingsIcon />} onClick={() => setOpenConfigModal(true)}>
                        Requisitos
                    </Button>
                </>
            )}
            <Button variant="contained" disableElevation startIcon={<AddIcon />} onClick={() => openTruckEditor(null)} sx={{ bgcolor: 'var(--accion)', '&:hover': { bgcolor: 'var(--accion-hover)' } }}>Nuevo camión</Button>
        </Stack>
      </Stack>

      {/* FILTROS BÚSQUEDA */}
      <Paper elevation={0} sx={{ p: 2, mb: 3, border: '1px solid var(--line)', borderRadius: '8px' }}>
          <Stack direction="row" spacing={2}>
              <CampoBusqueda etiqueta="Buscar por unidad" valor={searchUnidad} onCambio={(texto) => { setSearchUnidad(texto); setPage(0); }} />
              <CampoBusqueda etiqueta="Placa MEX o USA" valor={searchPlaca} onCambio={(texto) => { setSearchPlaca(texto); setPage(0); }} />
          </Stack>
      </Paper>

      {fallo && <CargaFallida que="los camiones" hayDatos={trucks.length > 0} cargando={loading} onReintentar={fetchData} />}

      <TruckTable
        fallo={fallo && trucks.length === 0}
          filteredTrucks={filteredTrucks} visibleConfigFields={visibleConfigFields} 
          page={page} setPage={setPage} rowsPerPage={rowsPerPage} setRowsPerPage={setRowsPerPage} 
          openTruckEditor={openTruckEditor} deleteTruck={deleteTruck} 
      />

      <ColumnConfigModal
          open={openColumnModal} onClose={() => setOpenColumnModal(false)}
          configFields={configFields} toggleColumnVisibility={toggleColumnVisibility}
      />

      <RequirementConfigModal 
          open={openConfigModal} onClose={() => setOpenConfigModal(false)}
          configFields={configFields} newField={newField} setNewField={setNewField} 
          handleCreateField={handleCreateField} handleDeleteField={handleDeleteField}
      />

      <TruckMasterFormModal 
          open={openTruckModal} onClose={() => setOpenTruckModal(false)}
          truckData={truckData} setTruckData={setTruckData} truckDocs={truckDocs} setTruckDocs={setTruckDocs}
          configFields={configFields} categories={categories} handleSaveTruck={handleSaveTruck} loading={guardando}
      />
    </Box>
  );
};

export default TruckAdmin;