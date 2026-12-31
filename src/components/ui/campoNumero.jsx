import { useState } from 'react';
import { flushSync } from 'react-dom';
import { formatearNumero, leerNumero, problemaDeNumero } from '../../utils/numeros';
import { marcaDeError } from '../../utils/primerError';
import { CampoValidado } from './campoValidado';
import { TextField } from './piezas';

export const CampoNumero = ({ etiqueta, label, value, onChange, decimales = 0, error, inputProps, ...props }) => {
  const [escrito, setEscrito] = useState(null);
  const [cambiando, setCambiando] = useState(false);
  const mensaje = !cambiando ? problemaDeNumero(value) || error : null;

  const alEntrar = ({ target }) => {
    queueMicrotask(() => {
      const todo = target.selectionStart === 0 && target.selectionEnd === target.value.length;
      flushSync(() => setEscrito(String(value ?? '')));
      if (todo) target.select();
    });
  };

  const campo = (
    <TextField
      fullWidth
      size="small"
      {...props}
      {...(label ? { label, ...marcaDeError(mensaje) } : { error: Boolean(mensaje) })}
      value={escrito ?? formatearNumero(value, decimales)}
      inputProps={{ inputMode: 'decimal', 'aria-label': label ? undefined : etiqueta, ...inputProps }}
      onFocus={alEntrar}
      onChange={(e) => { setCambiando(true); setEscrito(e.target.value); onChange(leerNumero(e.target.value) ?? e.target.value.trim()); }}
      onBlur={() => { setCambiando(false); setEscrito(null); }}
    />
  );

  return label ? campo : <CampoValidado etiqueta={etiqueta} error={mensaje}>{campo}</CampoValidado>;
};
