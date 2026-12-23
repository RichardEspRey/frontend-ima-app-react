import { InputAdornment, TextField } from './piezas';
import { Search } from './iconos';

export const CampoBusqueda = ({ etiqueta, valor, onCambio, ancho = 260 }) => (
  <TextField
    size="small"
    placeholder={etiqueta}
    value={valor}
    onChange={(evento) => onCambio(evento.target.value)}
    inputProps={{ 'aria-label': etiqueta }}
    InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }}
    sx={{ width: ancho, maxWidth: '100%' }}
  />
);
