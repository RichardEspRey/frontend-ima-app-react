import React, { useState, useEffect, useCallback } from 'react';
import { Box, Typography, Button, Grid, Stack, Chip, Divider, Zoom } from '@/components/ui/piezas'; 
import { PantallaCargando } from '@/components/ui/cargando';

import {
  Add as AddIcon, CheckCircle as CheckCircleIcon, ErrorOutline as ErrorOutlineIcon,
  WarningAmber as WarningAmberIcon, HelpOutline as HelpOutlineIcon,
} from '../components/ui/iconos';

import { comprobarGuardado } from '../utils/comprobarGuardado';
import { fechaISOLocal } from '../utils/fechas';
import Swal from '@/components/ui/dialogo';

import DocumentCard from '../components/ImaManager/DocumentCard';
import ConfigRequirementModal from '../components/ImaManager/ConfigRequirementModal';
import EditValueModal from '../components/ImaManager/EditValueModal';
import { mensajeDeError } from '../utils/errores';
import { CargaFallida } from '@/components/ui/cargaFallida';
import { Suelto } from '@/components/ui/estado';

const apiHost = import.meta.env.VITE_API_HOST;

const ImaManager = () => {
  const [loading, setLoading] = useState(true);
  const [fallo, setFallo] = useState(false);
  const [requisitos, setRequisitos] = useState([]);
  const [valores, setValores] = useState({});

  const [openConfigModal, setOpenConfigModal] = useState(false);
  const [newField, setNewField] = useState({ label: '', region: 'USA', tipo: 'file', tiene_vencimiento: true });

  const [openEditModal, setOpenEditModal] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [editData, setEditData] = useState({ valor_texto: '', fecha_vencimiento: null, file: null, currentUrl: null });

  const fetchData = useCallback(async () => {
    setLoading(true);
    const fd = new FormData();
    fd.append('op', 'getAll');
    try {
      const res = await fetch(`${apiHost}/IMA_Docsv2.php`, { method: 'POST', body: fd });
      const data = await res.json();
      if (data.status === 'success') {
        setRequisitos(data.requisitos);
        setValores(data.valores);
        setFallo(false);
      } else setFallo(true);
    } catch (error) { console.error('Error al cargar los documentos:', error); setFallo(true); }
    finally { setLoading(false); }
  }, [apiHost]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleCreateNewField = async () => {
    if (!newField.label) return Swal.fire('Oops', 'Asigna un nombre al requisito', 'warning');
    const fd = new FormData();
    fd.append('op', 'addConfig');
    fd.append('label', newField.label);
    fd.append('region', newField.region);
    fd.append('tipo', newField.tipo);
    fd.append('tiene_vencimiento', newField.tiene_vencimiento ? 1 : 0);

    try {
      await comprobarGuardado(await fetch(`${apiHost}/IMA_Docsv2.php`, { method: 'POST', body: fd }));
      setOpenConfigModal(false);
      setNewField({ label: '', region: 'USA', tipo: 'file', tiene_vencimiento: true });
      fetchData();
      Swal.fire({ toast: true, position: 'bottom-end', icon: 'success', title: 'Requisito creado', showConfirmButton: false, timer: 2000 });
    } catch (e) { Swal.fire('No se guardó', mensajeDeError(e), 'error'); }
  };

  const handleDeleteField = async (key_name, label) => {
    const { isConfirmed } = await Swal.fire({ 
        title: `¿Eliminar "${label}"?`, text: 'Dejará de mostrarse en el panel. Los datos capturados se conservan.', icon: 'warning', showCancelButton: true,
        confirmButtonText: 'Eliminar', confirmButtonColor: '#c62828',
        cancelButtonText: 'Cancelar', 
    });
    if (!isConfirmed) return;
    const fd = new FormData();
    fd.append('op', 'deleteConfig');
    fd.append('key_name', key_name);
    try {
      await comprobarGuardado(await fetch(`${apiHost}/IMA_Docsv2.php`, { method: 'POST', body: fd }));
      fetchData();
    } catch (e) { Swal.fire('No se eliminó', mensajeDeError(e), 'error'); }
  };

  const openEditor = (req) => {
    const val = valores[req.key_name];
    setEditItem(req);
    setEditData({
      valor_texto: val?.valor_texto || '',
      fecha_vencimiento: val?.fecha_vencimiento ? new Date(`${val.fecha_vencimiento}T00:00:00`) : null,
      file: null, currentUrl: val?.url_pdf || null
    });
    setOpenEditModal(true);
  };

  const handleSaveValue = async () => {
    const fd = new FormData();
    fd.append('op', 'Alta');
    fd.append('tipo_documento', editItem.key_name);
    if (editItem.tipo === 'text') fd.append('valor_texto', editData.valor_texto);
    if (editItem.tiene_vencimiento == 1 && editData.fecha_vencimiento) fd.append('fecha_vencimiento', fechaISOLocal(editData.fecha_vencimiento));
    if (editData.file) fd.append('documento', editData.file);

    setGuardando(true);
    try {
      await comprobarGuardado(await fetch(`${apiHost}/IMA_Docsv2.php`, { method: 'POST', body: fd }));
      setOpenEditModal(false);
      fetchData();
      Swal.fire({ toast: true, position: 'bottom-end', icon: 'success', title: 'Cambios guardados', showConfirmButton: false, timer: 2000 });
    } catch (e) { Swal.fire('No se guardó', mensajeDeError(e), 'error'); }
    finally { setGuardando(false); }
  };

  const getCardTheme = (req) => {
    const val = valores[req.key_name];
    if (!val || (!val.url_pdf && !val.valor_texto)) return { status: 'Faltante', forma: 'espera', color: 'var(--fg-subtle)', bg: 'var(--surface-2)', border: 'var(--line)', icon: <HelpOutlineIcon sx={{ color: 'var(--fg-subtle)' }} /> };
    if (req.tiene_vencimiento == 1 && val.fecha_vencimiento) {
        const diff = Math.floor((new Date(val.fecha_vencimiento) - new Date()) / (1000 * 60 * 60 * 24));
        if (diff < 0) return { status: 'Vencido', forma: 'error', color: 'var(--red-500)', bg: 'var(--red-50)', border: 'var(--red-300)', icon: <ErrorOutlineIcon sx={{ color: 'var(--red-500)' }} />, dateText: val.fecha_vencimiento };
        if (diff <= 30) return { status: 'Por Vencer', forma: 'alerta', color: 'var(--amber-500)', bg: 'var(--amber-50)', border: 'var(--amber-300)', icon: <WarningAmberIcon sx={{ color: 'var(--amber-500)' }} />, dateText: val.fecha_vencimiento };
        return { status: 'Vigente', forma: 'bien', color: 'var(--emerald-500)', bg: 'var(--green-50)', border: 'var(--emerald-300)', icon: <CheckCircleIcon sx={{ color: 'var(--emerald-500)' }} />, dateText: val.fecha_vencimiento };
    }
    return { status: 'Completado', forma: 'listo', color: 'var(--emerald-500)', bg: 'var(--green-50)', border: 'var(--emerald-300)', icon: <CheckCircleIcon sx={{ color: 'var(--emerald-500)' }} /> };
  };

  if (loading) return <PantallaCargando />;

  const usaReqs = requisitos.filter(r => r.region === 'USA');
  const mexReqs = requisitos.filter(r => r.region === 'MEX');

  return (
    <Box sx={{ p: 0 }}>
      <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', md: 'center' }} spacing={2} sx={{ mb: 5 }}>
          <Box>
            <Typography variant="h4" component="h1" fontWeight={650} color="var(--fg)" letterSpacing="-0.02em">Centro de documentos</Typography>
          </Box>
          <Button variant="contained" disableElevation startIcon={<AddIcon />} onClick={() => setOpenConfigModal(true)} sx={{ bgcolor: 'var(--accion)', '&:hover': { bgcolor: 'var(--accion-hover)' }, borderRadius: 2, fontWeight: 600, px: 3, py: 1 }}>
            Nuevo requisito
          </Button>
      </Stack>
      
      {fallo && <CargaFallida que="los documentos" hayDatos={requisitos.length > 0} cargando={loading} onReintentar={fetchData} />}

      <Stack spacing={5}>
          <Box>
              <Typography variant="h6" fontWeight={600} color="var(--fg)" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                  Requisitos USA <Suelto tenue className="font-normal">{usaReqs.length}</Suelto>
              </Typography>
              <Grid container spacing={3}>
                  {usaReqs.map((req, i) => (
                      <Zoom in style={{ transitionDelay: `${i * 50}ms` }} key={req.key_name}>
                          <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }}>
                              <DocumentCard req={req} theme={getCardTheme(req)} val={valores[req.key_name]} onEdit={() => openEditor(req)} />
                          </Grid>
                      </Zoom>
                  ))}
                  {usaReqs.length === 0 && <Typography color="text.secondary" sx={{ ml: 3, fontStyle: 'italic' }}>{fallo && requisitos.length === 0 ? 'Sin datos por mostrar.' : 'No hay requisitos configurados.'}</Typography>}
              </Grid>
          </Box>

          <Divider sx={{ borderStyle: 'dashed', borderColor: 'var(--line-strong)' }} />

          <Box>
              <Typography variant="h6" fontWeight={600} color="var(--fg)" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                  Requisitos MEX <Suelto tenue className="font-normal">{mexReqs.length}</Suelto>
              </Typography>
              <Grid container spacing={3}>
                  {mexReqs.map((req, i) => (
                      <Zoom in style={{ transitionDelay: `${i * 50}ms` }} key={req.key_name}>
                          <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }}>
                              <DocumentCard req={req} theme={getCardTheme(req)} val={valores[req.key_name]} onEdit={() => openEditor(req)} />
                          </Grid>
                      </Zoom>
                  ))}
                  {mexReqs.length === 0 && <Typography color="text.secondary" sx={{ ml: 3, fontStyle: 'italic' }}>{fallo && requisitos.length === 0 ? 'Sin datos por mostrar.' : 'No hay requisitos configurados.'}</Typography>}
              </Grid>
          </Box>
      </Stack>

      <ConfigRequirementModal 
          open={openConfigModal} onClose={() => setOpenConfigModal(false)}
          newField={newField} setNewField={setNewField} onSave={handleCreateNewField}
      />

      <EditValueModal 
          open={openEditModal} onClose={() => setOpenEditModal(false)}
          editItem={editItem} editData={editData} setEditData={setEditData}
          onSave={handleSaveValue} guardando={guardando} onDelete={() => { setOpenEditModal(false); handleDeleteField(editItem?.key_name, editItem?.label); }}
      />
    </Box>
  );
};

export default ImaManager;