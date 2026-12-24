import FieldLabel from './FieldLabel';

/**
 * El mensaje de error que va abajo de un campo.
 *
 * @param {object} props Propiedades del componente.
 * @param {(string|null)} [props.error] Qué está mal; sin él no se pinta nada.
 * @returns {(object|null)} El mensaje renderizado.
 */
export const MensajeDeCampo = ({ error }) =>
  error ? <p role="alert" className="mt-1 text-xs text-(--red-700)">{error}</p> : null;

/**
 * Un campo con su etiqueta arriba y su error abajo.
 *
 * @param {object} props Propiedades del componente.
 * @param {React.ReactNode} props.etiqueta El nombre del campo.
 * @param {(string|null)} [props.error] Qué está mal; sin él no se pinta nada.
 * @param {React.ReactNode} props.children El campo.
 * @returns {object} El campo renderizado.
 */
export const CampoValidado = ({ etiqueta, error, children }) => (
  <div data-error={error ? '' : undefined}>
    <FieldLabel>{etiqueta}</FieldLabel>
    {children}
    <MensajeDeCampo error={error} />
  </div>
);

/**
 * Cuántos datos faltan por corregir, para ponerlo junto al botón de guardar.
 *
 * @param {object} props Propiedades del componente.
 * @param {number} props.total Cuántos; con cero no se pinta nada.
 * @returns {(object|null)} El aviso renderizado.
 */
export const AvisoFaltan = ({ total }) =>
  total > 0 ? (
    <p role="status" className="m-0 text-sm text-(--red-700)">
      {total === 1 ? 'Falta corregir 1 dato.' : `Falta corregir ${total} datos.`}
    </p>
  ) : null;
