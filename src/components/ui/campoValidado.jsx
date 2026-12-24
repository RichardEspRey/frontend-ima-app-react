import FieldLabel from '../Gastos/FieldLabel';

export const CampoValidado = ({ etiqueta, error, children }) => (
  <div data-error={error ? '' : undefined}>
    <FieldLabel>{etiqueta}</FieldLabel>
    {children}
    {error && <p role="alert" className="mt-1 text-xs text-(--red-700)">{error}</p>}
  </div>
);
