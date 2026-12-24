import { useState } from 'react';
import { formatearNumero, leerNumero, problemaDeNumero } from '../lib/numeros';
import { CampoValidado } from './CampoValidado';
import { TextField } from './piezas';

/**
 * Campo para cantidades y dinero que acepta comas, espacios y signo de pesos.
 *
 * Al salir del campo lo ordena —`1250.5` queda `1,250.50`— y, si no se entiende, lo
 * dice ahí mismo. A quien lo usa siempre le llega el número limpio, o el texto tal cual
 * cuando no se pudo leer.
 *
 * @param {object} props Propiedades del componente; las demás van al campo.
 * @param {string} [props.etiqueta] El nombre, arriba del campo.
 * @param {(string|number)} props.value El número.
 * @param {Function} props.onChange Recibe el número como texto, no el evento.
 * @param {number} [props.decimales] Decimales que se muestran como mínimo.
 * @param {(string|null)} [props.error] Un error que ya se conoce de antes.
 * @param {object} [props.inputProps] Atributos del campo nativo.
 * @returns {object} El campo renderizado.
 */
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
