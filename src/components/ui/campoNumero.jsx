import { useState } from 'react';
import { formatearNumero, leerNumero, problemaDeNumero } from '../../utils/numeros';
import { CampoValidado } from './campoValidado';
import { TextField } from './piezas';

export const CampoNumero = ({ etiqueta, value, onChange, decimales = 0, error, inputProps, ...props }) => {
  const [escrito, setEscrito] = useState(null);
  const mensaje = escrito === null ? problemaDeNumero(value) || error : null;

  return (
    <CampoValidado etiqueta={etiqueta} error={mensaje}>
      <TextField
        fullWidth
        size="small"
        {...props}
        value={escrito ?? formatearNumero(value, decimales)}
        error={Boolean(mensaje)}
        inputProps={{ inputMode: 'decimal', 'aria-label': etiqueta, ...inputProps }}
        onFocus={() => setEscrito(String(value ?? ''))}
        onChange={(e) => { setEscrito(e.target.value); onChange(leerNumero(e.target.value) ?? e.target.value.trim()); }}
        onBlur={() => setEscrito(null)}
      />
    </CampoValidado>
  );
};
