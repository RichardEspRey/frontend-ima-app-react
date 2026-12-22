import { Typography } from './piezas';
import { COLOR } from './tokens';

/**
 * Etiqueta pequeña sobre un campo.
 *
 * @param {object} props Propiedades del componente.
 * @param {*} props.children El texto.
 * @returns {object} El componente renderizado.
 */
const FieldLabel = ({ children }) => (
  <Typography
    variant="caption"
    sx={{ display: 'block', mb: 0.5, color: COLOR.TEXTO_SUAVE, fontWeight: 600, fontSize: '0.75rem' }}
  >
    {children}
  </Typography>
);

export default FieldLabel;
