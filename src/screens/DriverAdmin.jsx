import React, { useRef, useState, useMemo } from 'react';
import { Box, Typography, TextField, Button, Stack, Paper, Tabs, Tab, Dialog, DialogTitle, DialogContent, DialogActions, Alert } from '@/components/ui/piezas';
import { PantallaCargando } from '@/components/ui/cargando';
import { Add as AddIcon, Settings as SettingsIcon, ViewColumn as ViewColumnIcon } from '../components/ui/iconos';
import { comprobarGuardado } from '../utils/comprobarGuardado';
import Swal from '@/components/ui/dialogo';

import DriverTable from '../components/DriverAdmin/DriverTable';
import ColumnConfigModal from '../components/DriverAdmin/ColumnConfigModal';
import RequirementConfigModal from '../components/DriverAdmin/RequirementConfigModal';
import DriverMasterFormModal from '../components/DriverAdmin/DriverMasterFormModal';

import { useAuthStore } from '../store/useAuthStore';
import HistorialDialog from '../components/HistorialDialog';
import { ENTIDAD_HISTORIAL, PERMISO_HISTORIAL } from '../utils/historial';
import { obtenerCalificaciones } from '../services/encuestas';
import DialogoCalificacion from '../components/Encuestas/DialogoCalificacion';
import { indicePorSujeto } from '../utils/encuestas';
import { mensajeDeError } from '../utils/errores';
import { nuevaClaveEnvio } from '../utils/claveEnvio';
import { CampoBusqueda } from '@/components/ui/campoBusqueda';
import { CargaFallida } from '@/components/ui/cargaFallida';
import { useListaGuardada } from '@/hooks/useListaGuardada';

const apiHost = import.meta.env.VITE_API_HOST;
const API_ENDPOINT = 'drivers_v2.php';
const SIN_CONDUCTORES = [];
const SIN_REQUISITOS = [];

const pedirCalificaciones = () => obtenerCalificaciones('conductor');

const pedirConductores = async () => {
  const fd = new FormData();
  fd.append('op', 'getInitData');
  const res = await fetch(`${apiHost}/${API_ENDPOINT}`, { method: 'POST', body: fd });
  const data = await res.json();
  if (data.status !== 'success') throw new Error(data.message || 'No se pudieron cargar los conductores.');
  return { requisitos: data.requisitos || [], drivers: data.drivers || [] };
};

const DriverAdmin = () => {
  // Estados Globales
  const [guardando, setGuardando] = useState(false);
  const [calificando, setCalificando] = useState(null);
  const [historialOperador, setHistorialOperador] = useState(null);
  const [search, setSearch] = useState('');
  
  // Paginación y Vistas
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Control de Tabs
  const [tabValue, setTabValue] = useState(0);

  // Control Modal de Bajas
  const [openBajaModal, setOpenBajaModal] = useState(false);
  const [driverToBaja, setDriverToBaja] = useState(null);
  const [bajaFormData, setBajaFormData] = useState({ motivo: '', fecha: '', observaciones: '' });

  // Control de Modales
  const [openConfigModal, setOpenConfigModal] = useState(false);
  const [openDriverModal, setOpenDriverModal] = useState(false);
  const claveEnvio = useRef('');
  const [openColumnModal, setOpenColumnModal] = useState(false); 
  
  // Datos Activos
  const [newField, setNewField] = useState({ label: '', categoria: 'Viaje', tipo: 'file', tiene_vencimiento: true });
  const [driverData, setDriverData] = useState({});
  const [driverDocs, setDriverDocs] = useState({});

  const { user, userPermissions } = useAuthStore();
  const veHistorial = userPermissions?.[PERMISO_HISTORIAL] === true;
  const isAdmin = user?.tipo_usuario?.toLowerCase() === 'admin';

  const {
    datos, cargando: loading, error, recargar: fetchData, ajustar,
  } = useListaGuardada(`conductores-${user?.id ?? ''}`, pedirConductores);
  const drivers = datos?.drivers ?? SIN_CONDUCTORES;
  const configFields = datos?.requisitos ?? SIN_REQUISITOS;
  const fallo = Boolean(error);

  const { datos: listaDeCalificaciones } = useListaGuardada(`calificaciones-conductor-${user?.id ?? ''}`, pedirCalificaciones);
  const calificaciones = useMemo(() => indicePorSujeto(listaDeCalificaciones ?? []), [listaDeCalificaciones]);

  // ==========================================
  // LÓGICA DE NEGOCIO (Controladores)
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
          setNewField({ label: '', categoria: 'Viaje', tipo: 'file', tiene_vencimiento: true });
          fetchData();
          Swal.fire({ toast: true, position: 'bottom-end', icon: 'success', title: 'Requisito creado', showConfirmButton: false, timer: 2000 });
      } catch (e) { Swal.fire('No se guardó', mensajeDeError(e), 'error'); }
  };

  const handleDeleteField = async (key_name, label) => {
      const { isConfirmed } = await Swal.fire({ 
          title: `¿Eliminar "${label}"?`, text: 'Dejará de mostrarse en la tabla. Los datos capturados se conservan.', icon: 'warning', 
          showCancelButton: true, confirmButtonText: 'Eliminar', confirmButtonColor: '#c62828',
          cancelButtonText: 'Cancelar',
      });
      if (!isConfirmed) return;
      const fd = new FormData(); fd.append('op', 'deleteConfig'); fd.append('key_name', key_name);
      try {
          await comprobarGuardado(await fetch(`${apiHost}/${API_ENDPOINT}`, { method: 'POST', body: fd }));
          fetchData();
      } catch (e) { Swal.fire('No se eliminó', mensajeDeError(e), 'error'); }
  };

  const openDriverEditor = (driver = null) => {
      if (driver) {
          setDriverData({ ...driver }); setDriverDocs({});
      } else {
          setDriverData({ nombre: '', curp: '', rfc: '', phone_mex: '', phone_usa: '', fecha_nacimiento: '', fecha_ingreso: '', docs: {} });
          setDriverDocs({});
      }
      claveEnvio.current = nuevaClaveEnvio();
      setOpenDriverModal(true);
  };

  const handleSaveDriver = async () => {
      if (!driverData.nombre) return Swal.fire('Falta el nombre', 'El nombre es obligatorio.', 'warning');
      setGuardando(true);

      const fd = new FormData(); fd.append('op', 'saveDriver');
      if (!driverData.driver_id) fd.append('clave_envio', claveEnvio.current);
      ['driver_id', 'nombre', 'fecha_nacimiento', 'fecha_ingreso', 'curp', 'rfc', 'phone_mex', 'phone_usa'].forEach(k => {
          if (driverData[k]) fd.append(k, driverData[k]);
      });

      configFields.forEach(req => {
          const k = req.key_name; const val = driverData.docs?.[k]; 
          if (req.tipo === 'text' && val?.valor_texto !== undefined) fd.append(`text_${k}`, val.valor_texto);
          if (req.tipo === 'file') {
              if (val?.fecha_vencimiento) fd.append(`date_${k}`, val.fecha_vencimiento.split('T')[0]);
              if (driverDocs[k]) fd.append(`file_${k}`, driverDocs[k]); 
          }
      });

      try {
          await comprobarGuardado(await fetch(`${apiHost}/${API_ENDPOINT}`, { method: 'POST', body: fd }));
          setOpenDriverModal(false); fetchData();
          Swal.fire('Conductor actualizado', '', 'success');
      } catch(e) { Swal.fire('No se guardó', mensajeDeError(e), 'error');
      } finally { setGuardando(false); }
  };

  const handleOpenBaja = (driver) => {
      setDriverToBaja(driver);
      setBajaFormData({ motivo: '', fecha: '', observaciones: '' });
      setOpenBajaModal(true);
  };

  const handleConfirmarBaja = async () => {
      if (!bajaFormData.motivo || !bajaFormData.fecha) {
          return Swal.fire('Campos obligatorios', 'El motivo y la fecha son obligatorios.', 'warning');
      }
      
      const fd = new FormData();
      fd.append('op', 'darDeBajaDriver');
      fd.append('driver_id', driverToBaja.driver_id);
      fd.append('motivo', bajaFormData.motivo);
      fd.append('fecha_baja', bajaFormData.fecha);
      fd.append('observaciones', bajaFormData.observaciones);

      try {
          const res = await fetch(`${apiHost}/${API_ENDPOINT}`, { method: 'POST', body: fd });
          const result = await res.json();
          if(result.status === 'success') {
              Swal.fire('Conductor dado de baja', '', 'success');
              setOpenBajaModal(false);
              fetchData(); // Refrescar los datos
          } else {
              throw new Error(result.message);
          }
      } catch (error) {
          Swal.fire('No se pudo procesar la baja', '', 'error');
      }
  };

  const deleteDriver = async (driver_id) => {
      const { isConfirmed } = await Swal.fire({ title: '¿Eliminar conductor?', icon: 'warning', showCancelButton: true, confirmButtonText: 'Eliminar', confirmButtonColor: '#c62828', cancelButtonText: 'Cancelar' });
      if (!isConfirmed) return;
      const fd = new FormData(); fd.append('op', 'deleteDriver'); fd.append('driver_id', driver_id);
      try {
          await comprobarGuardado(await fetch(`${apiHost}/${API_ENDPOINT}`, { method: 'POST', body: fd }));
          fetchData();
      } catch (e) { Swal.fire('No se eliminó', mensajeDeError(e), 'error'); }
  };

  // ==========================================
  // FILTROS EN MEMORIA
  // ==========================================
  // Cálculos de contadores y filtros
  const estadoFiltro = tabValue === 0 ? 'Activo' : 'Baja';
  const activosCount = drivers.filter(d => (d.estado || 'Activo') === 'Activo').length;
  const bajasCount = drivers.filter(d => (d.estado || 'Activo') === 'Baja').length;

  const filteredDrivers = useMemo(() => {
    return drivers.filter(d => 
        (d.estado || 'Activo') === estadoFiltro &&
        d.nombre.toLowerCase().includes(search.toLowerCase())
    );
  }, [drivers, search, tabValue]);
  const visibleConfigFields = configFields.filter(req => !Number(req.oculto_en_tabla));
  const categories = [...new Set(configFields.map(f => f.categoria))];

  if (loading && drivers.length === 0) return <PantallaCargando />;

  return (
    <Box sx={{ p: 0 }}>
      <style>{`.swal2-container { z-index: 2000 !important; }`}</style>

      {/* HEADER Y BOTONERA */}
      <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', md: 'center' }} mb={4} spacing={2}>
        <Box>
            <Typography variant="h4" component="h1" fontWeight={650} color="var(--fg)" letterSpacing="-0.02em">Administrador de conductores</Typography>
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
            <Button variant="contained" disableElevation startIcon={<AddIcon />} onClick={() => openDriverEditor(null)} sx={{ bgcolor: 'var(--accion)', '&:hover': { bgcolor: 'var(--accion-hover)' } }}>Nuevo conductor</Button>
        </Stack>
      </Stack>

      <Paper elevation={0} sx={{ mb: 3, border: '1px solid var(--line)', borderRadius: '8px', overflow: 'hidden' }}>
          {/* TABS */}
          <Box sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'var(--surface)' }}>
              <Tabs value={tabValue} onChange={(e, val) => { setTabValue(val); setPage(0); }}>
                  <Tab label={`Activos (${activosCount})`} />
                  <Tab label={`Bajas (${bajasCount})`} />
              </Tabs>
          </Box>
          <Box sx={{ p: 2 }}>
              <CampoBusqueda etiqueta="Buscar por nombre" valor={search} onCambio={(texto) => { setSearch(texto); setPage(0); }} />
          </Box>
      </Paper>

            {fallo && <CargaFallida que="los conductores" hayDatos={drivers.length > 0} cargando={loading} onReintentar={fetchData} />}

      <DriverTable
        fallo={fallo && drivers.length === 0}
          filteredDrivers={filteredDrivers} visibleConfigFields={visibleConfigFields} 
          page={page} setPage={setPage} rowsPerPage={rowsPerPage} setRowsPerPage={setRowsPerPage} 
          openDriverEditor={openDriverEditor} handleOpenBaja={handleOpenBaja}
          calificaciones={calificaciones}
          onVerCalificacion={setCalificando}
          onHistorial={veHistorial ? setHistorialOperador : undefined}
      />

      <HistorialDialog
          entidad={historialOperador ? ENTIDAD_HISTORIAL.OPERADOR : null}
          id={historialOperador?.driver_id}
          titulo={historialOperador?.nombre || 'Operador'}
          onClose={() => setHistorialOperador(null)}
      />

      <DialogoCalificacion
          sujetoId={calificando?.driver_id}
          nombre={calificando?.nombre}
          onClose={() => setCalificando(null)}
      />

      {/* MODAL DE BAJAS A AGREGAR ANTES DE CERRAR EL BOX PRINCIPAL */}
      <Dialog open={openBajaModal} onClose={() => setOpenBajaModal(false)} maxWidth="sm" fullWidth>
          <DialogTitle sx={{ fontWeight: 650, bgcolor: 'var(--surface)', color: 'var(--fg)', borderBottom: '1px solid var(--line)' }}>
              Dar de baja a conductor
          </DialogTitle>
          <DialogContent sx={{ mt: 2 }}>
              <Alert severity="warning" sx={{ mb: 3 }}>
                  Esta acción cambiará el estado del conductor a <b>"Baja"</b>.<br/>
                  El conductor ya no aparecerá en la lista de activos.
              </Alert>
              
              <Box mb={3} p={2} bgcolor="var(--surface-2)" borderRadius={2} border="1px solid var(--line)">
                  <Typography variant="body2" color="text.secondary">Conductor</Typography>
                  <Typography variant="subtitle1" fontWeight={600}>{driverToBaja?.nombre}</Typography>
                  <Typography variant="caption" color="text.secondary">ID: {driverToBaja?.driver_id}</Typography>
              </Box>

              <Stack spacing={2}>
                  <TextField 
                      label="Motivo de baja" required fullWidth size="small" 
                      value={bajaFormData.motivo} onChange={(e) => setBajaFormData({...bajaFormData, motivo: e.target.value})} 
                  />
                  <TextField 
                      label="Fecha de baja" type="date" required fullWidth size="small" InputLabelProps={{ shrink: true }} 
                      value={bajaFormData.fecha} onChange={(e) => setBajaFormData({...bajaFormData, fecha: e.target.value})} 
                  />
                  <TextField 
                      label="Observaciones" fullWidth size="small" multiline rows={3} placeholder="Opcional…"
                      value={bajaFormData.observaciones} onChange={(e) => setBajaFormData({...bajaFormData, observaciones: e.target.value})} 
                  />
              </Stack>
          </DialogContent>
          <DialogActions sx={{ p: 2, bgcolor: 'var(--surface-2)', borderTop: '1px solid var(--line)' }}>
              <Button onClick={() => setOpenBajaModal(false)} color="inherit">Cancelar</Button>
              <Button onClick={handleConfirmarBaja} variant="contained" color="error" disableElevation>Confirmar baja</Button>
          </DialogActions>
      </Dialog>

      <ColumnConfigModal
          open={openColumnModal} onClose={() => setOpenColumnModal(false)}
          configFields={configFields} toggleColumnVisibility={toggleColumnVisibility}
      />

      <RequirementConfigModal 
          open={openConfigModal} onClose={() => setOpenConfigModal(false)}
          configFields={configFields} newField={newField} setNewField={setNewField} 
          handleCreateField={handleCreateField} handleDeleteField={handleDeleteField}
      />

      <DriverMasterFormModal 
          open={openDriverModal} onClose={() => setOpenDriverModal(false)}
          driverData={driverData} setDriverData={setDriverData} driverDocs={driverDocs} setDriverDocs={setDriverDocs}
          configFields={configFields} categories={categories} handleSaveDriver={handleSaveDriver} loading={guardando}
      />
    </Box>
  );
};

export default DriverAdmin;