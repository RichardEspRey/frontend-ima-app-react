import React, { useState } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography, TextField, Box, Stack, Chip } from '@/components/ui/piezas';
import { CheckCircleOutline as CheckCircleOutlineIcon } from './ui/iconos';
import {
  DIALOG_PAPER_SX, DIALOG_TITLE_SX, DIALOG_CONTENT_SX, DIALOG_ACTIONS_SX, SECTION_TITLE_SX, SECTION_LABEL_SX,
  CARD_SX, DARK_BTN_SX, GHOST_BTN_SX, INPUT_SX, CHIP_NEUTRO_SX, CHIP_OK_SX, CHIP_WARN_SX, CHIP_DANGER_SX,
} from '../styles/estilosTabla';
import { hoyLocal, fechaDePagoValida, fechaDeFinalizacion, fechaCorta, diasEntre } from '../utils/ventas';
import { money } from '../utils/financeHelpers';

const NUMERO_SX = { fontVariantNumeric: 'lining-nums' };

const Dato = ({ etiqueta, children }) => (
  <Box sx={{ minWidth: 0 }}>
    <Typography sx={SECTION_LABEL_SX}>{etiqueta}</Typography>
    <Typography variant="body2" sx={{ color: 'var(--fg)', fontWeight: 600, ...NUMERO_SX }} noWrap>{children}</Typography>
  </Box>
);

const chipDeDias = (dias) => {
  if (dias > 45) return CHIP_DANGER_SX;
  if (dias > 30) return CHIP_WARN_SX;
  return CHIP_OK_SX;
};

const Contenido = ({ etapa, onConfirmar, onCancelar }) => {
  const hoy = hoyLocal();
  const [fecha, setFecha] = useState(hoy);
  const inicio = fechaDeFinalizacion(etapa);
  const problema = fechaDePagoValida(fecha, etapa, hoy);
  const dias = problema ? null : diasEntre(inicio, fecha);
  const ruta = [etapa.origin, etapa.destination].filter(Boolean).join(' → ');

  return (
    <>
      <DialogTitle sx={DIALOG_TITLE_SX}>
        <Typography variant="h6" sx={SECTION_TITLE_SX}>¿En qué fecha se hizo el pago?</Typography>
        <Typography variant="body2" color="var(--fg-subtle)">Con esta fecha se calculan los días de crédito.</Typography>
      </DialogTitle>
      <DialogContent sx={{ ...DIALOG_CONTENT_SX, '&&': { pt: { xs: 2, md: 3 } } }}>
        <Box sx={{ ...CARD_SX, bgcolor: 'var(--surface)', display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 2 }}>
          <Dato etiqueta="INVOICE">{etapa.invoice_number || '—'}</Dato>
          <Dato etiqueta="TARIFA">{etapa.rate_tarifa != null ? money(etapa.rate_tarifa) : '—'}</Dato>
          <Dato etiqueta="COMPAÑÍA">{etapa.company_name || '—'}</Dato>
          <Dato etiqueta="COBRADA EL">{inicio ? fechaCorta(inicio) : '—'}</Dato>
          {ruta && <Box sx={{ gridColumn: '1 / -1' }}><Dato etiqueta="RUTA">{ruta}</Dato></Box>}
        </Box>

        <TextField
          autoFocus
          type="date"
          label="Fecha del pago"
          fullWidth
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
          error={Boolean(problema)}
          helperText={problema || ' '}
          InputLabelProps={{ shrink: true }}
          inputProps={{ max: hoy, ...(inicio ? { min: inicio } : {}) }}
          InputProps={{ sx: { ...INPUT_SX, bgcolor: 'var(--surface)' } }}
          sx={{ mt: 3 }}
        />

        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mt: 0.5 }}>
          <Typography variant="body2" color="var(--fg-muted)">Días de crédito</Typography>
          <Chip
            size="small"
            label={dias == null ? '—' : `${dias} ${dias === 1 ? 'día' : 'días'}`}
            sx={{ ...(dias == null ? CHIP_NEUTRO_SX : chipDeDias(dias)), ...NUMERO_SX }}
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={DIALOG_ACTIONS_SX}>
        <Button variant="outlined" onClick={onCancelar} sx={GHOST_BTN_SX}>Cancelar</Button>
        <Button variant="contained" onClick={() => onConfirmar(fecha)} disabled={Boolean(problema)} startIcon={<CheckCircleOutlineIcon />} sx={DARK_BTN_SX}>
          Marcar como pagada
        </Button>
      </DialogActions>
    </>
  );
};

export const DialogoFechaDePago = ({ etapa, onConfirmar, onCancelar }) => (
  <Dialog open={Boolean(etapa)} onClose={onCancelar} maxWidth="xs" fullWidth PaperProps={{ sx: DIALOG_PAPER_SX }}>
    {etapa && <Contenido key={etapa.trip_stage_id} etapa={etapa} onConfirmar={onConfirmar} onCancelar={onCancelar} />}
  </Dialog>
);
