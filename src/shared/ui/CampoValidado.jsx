import FieldLabel from './FieldLabel';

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
    {error && <p role="alert" className="mt-1 text-xs text-(--red-700)">{error}</p>}
  </div>
);
