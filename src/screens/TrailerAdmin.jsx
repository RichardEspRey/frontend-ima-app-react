import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { Box, Typography, TextField, Button, Stack, Paper } from '@/components/ui/piezas';
import { PantallaCargando } from '@/components/ui/cargando';

import { Add as AddIcon, Settings as SettingsIcon, ViewColumn as ViewColumnIcon } from '../components/ui/iconos';
import { comprobarGuardado } from '../utils/comprobarGuardado';
import Swal from '@/components/ui/dialogo';

import TrailerTable from '../components/TrailerAdmin/TrailerTable';
import ColumnConfigModal from '../components/TrailerAdmin/ColumnConfigModal';
import RequirementConfigModal from '../components/TrailerAdmin/RequirementConfigModal';
import TrailerMasterFormModal from '../components/TrailerAdmin/TrailerMasterFormModal';

import { useAuthStore } from '../store/useAuthStore';
import { mensajeDeError } from '../utils/errores';
import { nuevaClaveEnvio } from '../utils/claveEnvio';
import { CampoBusqueda } from '@/components/ui/campoBusqueda';
import { CargaFallida } from '@/components/ui/cargaFallida';

const apiHost = import.meta.env.VITE_API_HOST;
const API_ENDPOINT = 'cajas_v2.php';

const TrailerAdmin = () => {
  // Estados Globales
  const [loading, setLoading] = useState(true);
  const [fallo, setFallo] = useState(false);
  const [cajas, setCajas] = useState([]);
  const [configFields, setConfigFields] = useState([]);
  
  // Búsquedas
  const [searchCaja, setSearchCaja] = useState('');
  const [searchPlaca, setSearchPlaca] = useState('');

  // Paginación y Vista
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [hiddenColumns, setHiddenColumns] = useState([]); 

  // Modales
  const [openConfigModal, setOpenConfigModal] = useState(false);
  const [openTrailerModal, setOpenTrailerModal] = useState(false);
  const claveEnvio = useRef('');
  const [openColumnModal, setOpenColumnModal] = useState(false); 
  
  // Datos
  const [newField, setNewField] = useState({ label: '', categoria: 'USA', tipo: 'file', tiene_vencimiento: true });
  const [trailerData, setTrailerData] = useState({});
  const [trailerDocs, setTrailerDocs] = useState({});

  const { user } = useAuthStore();
  const isAdmin = user?.tipo_usuario?.toLowerCase() === 'admin';
  
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
        const fd = new FormData();
        fd.append('op', 'getInitData');
        const res = await fetch(`${apiHost}/${API_ENDPOINT}`, { method: 'POST', body: fd });
        const data = await res.json();
        if (data.status === 'success') {
            setConfigFields(data.requisitos || []);
            setCajas(data.cajas || []);
            setFallo(false);
        } else setFallo(true);
    } catch (error) { console.error('Error al cargar las cajas:', error); setFallo(true); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // ==========================================
  // CONTROLADORES LÓGICOS
  // ==========================================
  const toggleColumnVisibility = (key_name) => setHiddenColumns(prev => prev.includes(key_name) ? prev.filter(k => k !== key_name) : [...prev, key_name]);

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

  const openTrailerEditor = (caja = null) => {
      if (caja) { setTrailerData({ ...caja }); setTrailerDocs({}); } 
      else { setTrailerData({ no_caja: '', no_placa: '', estado_placa: '', no_vin: '', docs: {} }); setTrailerDocs({}); }
      claveEnvio.current = nuevaClaveEnvio();
      setOpenTrailerModal(true);
  };

  const handleSaveTrailer = async () => {
      if (!trailerData.no_caja) return Swal.fire('Falta el número', 'El número de caja es obligatorio.', 'warning');
      setLoading(true);

      const fd = new FormData(); fd.append('op', 'saveTrailer');
      if (!trailerData.caja_id) fd.append('clave_envio', claveEnvio.current);
      ['caja_id', 'no_caja', 'no_placa', 'estado_placa', 'no_vin'].forEach(k => { if (trailerData[k]) fd.append(k, trailerData[k]); });

      configFields.forEach(req => {
          const k = req.key_name; const val = trailerData.docs?.[k]; 
          if (req.tipo === 'text' && val?.valor_texto !== undefined) fd.append(`text_${k}`, val.valor_texto);
          if (req.tipo === 'file') {
              if (val?.fecha_vencimiento) fd.append(`date_${k}`, val.fecha_vencimiento.split('T')[0]);
              if (trailerDocs[k]) fd.append(`file_${k}`, trailerDocs[k]); 
          }
      });

      try {
          await comprobarGuardado(await fetch(`${apiHost}/${API_ENDPOINT}`, { method: 'POST', body: fd }));
          setOpenTrailerModal(false); fetchData();
          Swal.fire('Caja actualizada', '', 'success');
      } catch(e) { Swal.fire('No se guardó', mensajeDeError(e), 'error'); setLoading(false); }
  };

  const deleteTrailer = async (caja_id) => {
      const { isConfirmed } = await Swal.fire({ title: '¿Eliminar caja?', icon: 'warning', showCancelButton: true, confirmButtonText: 'Eliminar', confirmButtonColor: '#c62828', cancelButtonText: 'Cancelar' });
      if (!isConfirmed) return;
      const fd = new FormData(); fd.append('op', 'deleteTrailer'); fd.append('caja_id', caja_id);
      try {
          await comprobarGuardado(await fetch(`${apiHost}/${API_ENDPOINT}`, { method: 'POST', body: fd }));
          fetchData();
      } catch (e) { Swal.fire('No se eliminó', mensajeDeError(e), 'error'); }
  };

  // ==========================================
  // FILTROS EN MEMORIA
  // ==========================================
  const filteredCajas = useMemo(() => {
    return cajas.filter(c => {
        const matchCaja = !searchCaja || String(c.no_caja || '').toLowerCase().includes(searchCaja.toLowerCase());
        const matchPlaca = !searchPlaca || String(c.no_placa || '').toLowerCase().includes(searchPlaca.toLowerCase());
        return matchCaja && matchPlaca;
    });
  }, [cajas, searchCaja, searchPlaca]);

  const categories = [...new Set(configFields.map(f => f.categoria))];
  const visibleConfigFields = configFields.filter(req => !hiddenColumns.includes(req.key_name));

  if (loading && cajas.length === 0) return <PantallaCargando />;

  return (
    <Box sx={{ p: 0 }}>
      <style>{`.swal2-container { z-index: 2000 !important; }`}</style>

      {/* HEADER */}
      <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', md: 'center' }} mb={4} spacing={2}>
        <Box>
            <Typography variant="h4" component="h1" fontWeight={650} color="var(--fg)" letterSpacing="-0.02em">Administrador de cajas</Typography>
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
            <Button variant="contained" disableElevation startIcon={<AddIcon />} onClick={() => openTrailerEditor(null)} sx={{ bgcolor: 'var(--accion)', '&:hover': { bgcolor: 'var(--accion-hover)' } }}>Nueva caja</Button>
        </Stack>
      </Stack>

      {/* FILTROS BÚSQUEDA */}
      <Paper elevation={0} sx={{ p: 2, mb: 3, border: '1px solid var(--line)', borderRadius: '8px' }}>
          <Stack direction="row" spacing={2}>
              <CampoBusqueda etiqueta="Buscar por no. de caja" valor={searchCaja} onCambio={(texto) => { setSearchCaja(texto); setPage(0); }} />
              <CampoBusqueda etiqueta="Buscar por placa" valor={searchPlaca} onCambio={(texto) => { setSearchPlaca(texto); setPage(0); }} />
          </Stack>
      </Paper>

      {fallo && <CargaFallida que="las cajas" hayDatos={cajas.length > 0} cargando={loading} onReintentar={fetchData} />}

      <TrailerTable
        fallo={fallo && cajas.length === 0}
          filteredCajas={filteredCajas} visibleConfigFields={visibleConfigFields} 
          page={page} setPage={setPage} rowsPerPage={rowsPerPage} setRowsPerPage={setRowsPerPage} 
          openTrailerEditor={openTrailerEditor} deleteTrailer={deleteTrailer} 
      />

      <ColumnConfigModal 
          open={openColumnModal} onClose={() => setOpenColumnModal(false)}
          configFields={configFields} hiddenColumns={hiddenColumns} toggleColumnVisibility={toggleColumnVisibility}
      />

      <RequirementConfigModal 
          open={openConfigModal} onClose={() => setOpenConfigModal(false)}
          configFields={configFields} newField={newField} setNewField={setNewField} 
          handleCreateField={handleCreateField} handleDeleteField={handleDeleteField}
      />

      <TrailerMasterFormModal 
          open={openTrailerModal} onClose={() => setOpenTrailerModal(false)}
          trailerData={trailerData} setTrailerData={setTrailerData} trailerDocs={trailerDocs} setTrailerDocs={setTrailerDocs}
          configFields={configFields} categories={categories} handleSaveTrailer={handleSaveTrailer} loading={loading}
      />
    </Box>
  );
};

export default TrailerAdmin;