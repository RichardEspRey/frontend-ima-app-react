import { useState } from 'react';
import { flushSync } from 'react-dom';
import { formatearNumero, leerNumero, problemaDeNumero } from '../lib/numeros';
import { marcaDeError } from '../lib/primerError';
import { CampoValidado } from './CampoValidado';
import { TextField } from './piezas';

/**
 * Campo para cantidades y dinero que acepta comas, espacios y signo de pesos.
 *
 * Al salir del campo lo ordena —`1250.5` queda `1,250.50`— y, si no se entiende, lo
 * dice ahí mismo. A quien lo usa siempre le llega el número limpio, o el texto tal cual
 * cuando no se pudo leer.
 *
 * El error se esconde mientras se escribe, pero no por entrar al campo: al guardar, el
 * cursor cae en el primer campo mal y ahí es donde más falta hace leerlo.
 *
 * @param {object} props Propiedades del componente; las demás van al campo.
 * @param {string} [props.etiqueta] El nombre, arriba del campo.
 * @param {string} [props.label] El nombre, si va con la etiqueta propia de `TextField`.
 * @param {(string|number)} props.value El número.
 * @param {Function} props.onChange Recibe el número como texto, no el evento.
 * @param {number} [props.decimales] Decimales que se muestran como mínimo.
 * @param {(string|null)} [props.error] Un error que ya se conoce de antes.
 * @param {object} [props.inputProps] Atributos del campo nativo.
 * @returns {object} El campo renderizado.
 */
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
