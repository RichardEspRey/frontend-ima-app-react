import {
  Typography,
  Stack,
  Box,
  TextField,
  InputAdornment,
  IconButton,
  Button,
  Tooltip,
} from "../../../shared/ui/piezas";
import {
  DeleteOutline as DeleteOutlineIcon,
  AddCircleOutline as AddCircleOutlineIcon,
  ReceiptLong as ReceiptLongIcon,
} from "../../../shared/ui/iconos";

/**
 * Anticipos y gastos que entran en el ticket de pago.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.avances Los anticipos.
 * @param {Function} props.handleAvanceChange Cambia un anticipo.
 * @param {number} props.visibleAdvances Cuántos anticipos se muestran.
 * @param {Function} props.addNextAdvance Muestra otro anticipo.
 * @param {Function} props.removeAdvance Quita un anticipo.
 * @param {(Array|number)} props.gastos Los gastos.
 * @param {Function} props.setGastos Cambia los gastos.
 * @param {Function} props.setOpenGastosModal Abre la lista de gastos.
 * @returns {object} El componente renderizado.
 */
const TicketDeductions = ({ 
    avances, handleAvanceChange, visibleAdvances, addNextAdvance, removeAdvance, 
    gastos, setGastos, setOpenGastosModal 
}) => {
  return (
    <>
      <Typography variant="subtitle2" textTransform="uppercase" color="text.secondary" mb={2}>Deducciones y gastos</Typography>
      <Stack spacing={2}>
          <Box sx={{ border: '1px solid var(--line)', p: 2, borderRadius: '8px' }}>
              <Typography variant="caption" fontWeight={600} color="text.secondary" gutterBottom>Anticipos / avances</Typography>
              <Stack spacing={1}>
                  <TextField 
                      fullWidth size="small" label="Avance 1" type="number" 
                      value={avances.a1} onChange={(e) => handleAvanceChange('a1', e.target.value)} 
                      InputProps={{ startAdornment: <InputAdornment position="start">$</InputAdornment> }} 
                  />

                  {visibleAdvances >= 2 && (
                      <Stack direction="row" spacing={1}>
                          <TextField 
                              fullWidth size="small" label="Avance 2" type="number" 
                              value={avances.a2} onChange={(e) => handleAvanceChange('a2', e.target.value)} 
                              InputProps={{ startAdornment: <InputAdornment position="start">$</InputAdornment> }} 
                          />
                          <IconButton aria-label="Eliminar" size="small" color="error" onClick={() => removeAdvance('a2', 1)}>
                              <DeleteOutlineIcon />
                          </IconButton>
                      </Stack>
                  )}

                  {visibleAdvances >= 3 && (
                      <Stack direction="row" spacing={1}>
                          <TextField 
                              fullWidth size="small" label="Avance 3" type="number" 
                              value={avances.a3} onChange={(e) => handleAvanceChange('a3', e.target.value)} 
                              InputProps={{ startAdornment: <InputAdornment position="start">$</InputAdornment> }} 
                          />
                          <IconButton aria-label="Eliminar" size="small" color="error" onClick={() => removeAdvance('a3', 2)}>
                              <DeleteOutlineIcon />
                          </IconButton>
                      </Stack>
                  )}

                  {visibleAdvances < 3 && (
                      <Button 
                          size="small" startIcon={<AddCircleOutlineIcon />} onClick={addNextAdvance}
                          sx={{ textTransform: 'none', justifyContent: 'flex-start', color: 'primary.main' }}
                      >
                          Agregar otro anticipo
                      </Button>
                  )}
              </Stack>
          </Box>

          <Stack direction="row" spacing={1} alignItems="flex-end">
              <TextField
                  fullWidth size="small" label="Gastos de viaje" type="number"
                  value={gastos} onChange={(e) => setGastos(e.target.value)}
                  InputProps={{ startAdornment: <InputAdornment position="start">$</InputAdornment> }}
              />
              <Tooltip title="Ver detalle de gastos">
                  <IconButton color="primary" onClick={() => setOpenGastosModal(true)} sx={{ border: '1px solid var(--line-strong)', borderRadius: '6px', width: 36, height: 36 }}>
                      <ReceiptLongIcon />
                  </IconButton>
              </Tooltip>
          </Stack>
      </Stack>
    </>
  );
};

export default TicketDeductions;