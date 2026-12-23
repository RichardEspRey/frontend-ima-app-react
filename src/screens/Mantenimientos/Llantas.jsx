import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Box, Typography } from '@/components/ui/piezas';
import { CargaFallida } from '@/components/ui/cargaFallida';
import Swal from '@/components/ui/dialogo';
import { Pestanas } from '@/components/ui/pestanas';
import { EsquemaLlantasModal } from '../../components/Mantenimientos/Llantas/EsquemaLlantasModal';
import { TablaLlantas } from '../../components/Mantenimientos/Llantas/TablaLlantas';
import { SON_DATOS_DE_EJEMPLO, obtenerUnidadesConLlantas, registrarCambioDeLlantas } from '../../services/llantas';
import { PAGE_SHELL_SX, PAGE_TITLE_SX } from '../../styles/estilosTabla';
import { crearCandado } from '../../utils/candado';
import { mensajeDeError } from '../../utils/errores';
import { filasDeLlantas } from '../../utils/llantas';

const PESTANAS = [{ id: 'camion', label: 'Camiones' }, { id: 'caja', label: 'Cajas' }];

export default function Llantas() {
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

  const registrar = (unidad, posiciones) => conCandado(async () => {
    try {
      const actualizada = await registrarCambioDeLlantas(unidad, posiciones);
      setUnidades((lista) => lista.map((u) => (u.id === actualizada.id ? actualizada : u)));
      if (SON_DATOS_DE_EJEMPLO) Swal.fire('Cambio de ejemplo', 'Se ve en la pantalla, pero no se guardó.', 'info');
      else Swal.fire({ title: 'Cambio registrado', icon: 'success', timer: 1400, showConfirmButton: false });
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

      {SON_DATOS_DE_EJEMPLO && (
        <Alert severity="warning" sx={{ mb: 2 }}>Datos de ejemplo. Las unidades, fechas y millas no son reales, y los cambios que registres aquí no se guardan.</Alert>
      )}
      {fallo && <CargaFallida que="las llantas" hayDatos={unidades.length > 0} cargando={cargando} onReintentar={cargar} />}

      <Pestanas valor={tipo} onCambio={setTipo} opciones={PESTANAS} etiqueta="Tipo de unidad" compacta className="mb-4" />

      <TablaLlantas filas={filas} cargando={cargando} fallo={fallo} onVerEsquema={setAbiertaId} />

      <EsquemaLlantasModal unidad={abierta} guardando={guardando} ejemplo={SON_DATOS_DE_EJEMPLO} onCerrar={() => setAbiertaId(null)} onRegistrar={registrar} />
    </Box>
  );
}
