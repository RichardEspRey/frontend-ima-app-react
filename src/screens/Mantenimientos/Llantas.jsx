import { useCallback, useEffect, useMemo, useState } from 'react';
import { Box, Typography } from '@/components/ui/piezas';
import { CargaFallida } from '@/components/ui/cargaFallida';
import Swal from '@/components/ui/dialogo';
import { Pestanas } from '@/components/ui/pestanas';
import { EsquemaLlantasModal } from '../../components/Mantenimientos/Llantas/EsquemaLlantasModal';
import { TablaLlantas } from '../../components/Mantenimientos/Llantas/TablaLlantas';
import { obtenerUnidadesConLlantas, registrarCambioDeLlantas } from '../../services/llantas';
import { useAuthStore } from '../../store/useAuthStore';
import { PAGE_SHELL_SX, PAGE_TITLE_SX } from '../../styles/estilosTabla';
import { crearCandado } from '../../utils/candado';
import { mensajeDeError } from '../../utils/errores';
import { filasDeLlantas } from '../../utils/llantas';

const PESTANAS = [{ id: 'camion', label: 'Camiones' }, { id: 'caja', label: 'Cajas' }];

export default function Llantas() {
  const usuarioId = useAuthStore((estado) => estado.user?.id);
  const [tipo, setTipo] = useState('camion');
  const [unidades, setUnidades] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [fallo, setFallo] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [abiertaId, setAbiertaId] = useState(null);
  const [conCandado] = useState(() => crearCandado(setGuardando));

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      setUnidades(await obtenerUnidadesConLlantas());
      setFallo(false);
    } catch (error) {
      console.error('Error al cargar las llantas:', error);
      setFallo(true);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  const filas = useMemo(() => filasDeLlantas(unidades.filter((u) => u.tipo === tipo)), [unidades, tipo]);
  const abierta = unidades.find((u) => u.id === abiertaId) ?? null;

  // Devuelve si se guardó, para que el modal salga del modo de cambio.
  const registrar = (cambio) => conCandado(async () => {
    try {
      await registrarCambioDeLlantas({ ...cambio, usuarioId });
      Swal.fire({ title: 'Cambio registrado', icon: 'success', timer: 1400, showConfirmButton: false });
      await cargar();
      return true;
    } catch (error) {
      Swal.fire('No se pudo registrar el cambio', mensajeDeError(error), 'error');
      return false;
    }
  });

  return (
    <Box sx={PAGE_SHELL_SX}>
      <Box mb={3}>
        <Typography variant="h4" component="h1" fontWeight={650} color="var(--fg)" letterSpacing="-0.02em" sx={PAGE_TITLE_SX}>Control de llantas</Typography>
        <Typography variant="body2" color="var(--fg-muted)" sx={{ mt: 0.5 }}>Fecha y millas recorridas desde el último cambio de cada llanta.</Typography>
      </Box>

      {fallo && <CargaFallida que="las llantas" hayDatos={unidades.length > 0} cargando={cargando} onReintentar={cargar} />}

      <Pestanas valor={tipo} onCambio={setTipo} opciones={PESTANAS} etiqueta="Tipo de unidad" compacta className="mb-4" />

      <TablaLlantas filas={filas} cargando={cargando} fallo={fallo} onVerEsquema={setAbiertaId} />

      <EsquemaLlantasModal unidad={abierta} guardando={guardando} onCerrar={() => setAbiertaId(null)} onRegistrar={registrar} />
    </Box>
  );
}
