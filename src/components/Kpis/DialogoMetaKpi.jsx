import { useEffect, useState } from 'react';
import {
  Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, InputAdornment, Radio, RadioGroup,
  TextField, Typography,
} from '@mui/material';
import { BASES_FECHA, SENTIDO, usaBaseFecha, validarMeta } from '../../utils/kpis';
import { guardarMetaKpi } from '../../services/kpis';

const DialogoMetaKpi = ({ kpi, onClose, onGuardado }) => {
  const [meta, setMeta] = useState('');
  const [baseFecha, setBaseFecha] = useState('regreso');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!kpi) return;
    setMeta(kpi.meta === null || kpi.meta === undefined ? '' : String(kpi.meta));
    setBaseFecha(kpi.base_fecha || 'regreso');
    setError('');
  }, [kpi]);

  const guardar = async () => {
    const validada = validarMeta(meta);
    if (!validada.ok) {
      setError(validada.error);
      return;
    }
    setGuardando(true);
    try {
      await guardarMetaKpi(kpi.clave, { meta: validada.meta, baseFecha: usaBaseFecha(kpi) ? baseFecha : undefined });
      onGuardado?.();
      onClose();
    } catch (err) {
      setError(err.message || 'No se pudo guardar la meta.');
    } finally {
      setGuardando(false);
    }
  };

  const esTope = kpi?.sentido === SENTIDO.TOPE;

  return (
    <Dialog open={Boolean(kpi)} onClose={guardando ? undefined : onClose} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
      <DialogTitle sx={{ fontWeight: 800, pb: 0.5 }}>{kpi?.nombre}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="#64748b" sx={{ mb: 2 }}>
          {esTope
            ? 'Es un máximo: el mes queda en verde si se queda en este número o debajo, y en rojo si lo pasa.'
            : 'El mes queda en verde si llega o pasa este número, y en rojo si se queda debajo.'}
          {' '}Aplica a los 12 meses. Déjalo vacío para quitar la meta.
        </Typography>
        <TextField
          autoFocus
          fullWidth
          label={esTope ? 'Máximo por mes' : 'Meta por mes'}
          type="number"
          value={meta}
          onChange={(e) => { setMeta(e.target.value); setError(''); }}
          onKeyDown={(e) => { if (e.key === 'Enter') guardar(); }}
          error={Boolean(error)}
          helperText={error || ' '}
          slotProps={{
            htmlInput: { min: 0 },
            input: { endAdornment: <InputAdornment position="end">{kpi?.unidad}</InputAdornment> },
          }}
        />
        {usaBaseFecha(kpi) && (
          <>
            <Typography variant="caption" fontWeight={700} color="#475569" sx={{ display: 'block', mt: 1 }}>
              ¿En qué mes cuenta un viaje?
            </Typography>
            <RadioGroup row value={baseFecha} onChange={(e) => setBaseFecha(e.target.value)}>
              {BASES_FECHA.map((b) => (
                <FormControlLabel key={b.id} value={b.id} control={<Radio size="small" />} label={<Typography variant="body2">{b.nombre}</Typography>} />
              ))}
            </RadioGroup>
          </>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={guardando} sx={{ textTransform: 'none', fontWeight: 700, color: '#64748b' }}>
          Cancelar
        </Button>
        <Button
          onClick={guardar}
          disabled={guardando}
          variant="contained"
          sx={{ textTransform: 'none', fontWeight: 700, bgcolor: '#0f172a', boxShadow: 'none', '&:hover': { bgcolor: '#1e293b' } }}
        >
          {guardando ? 'Guardando…' : 'Guardar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default DialogoMetaKpi;
