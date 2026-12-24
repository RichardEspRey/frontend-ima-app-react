import FieldLabel from '../Gastos/FieldLabel';

export const MensajeDeCampo = ({ error }) =>
  error ? <p role="alert" className="mt-1 text-xs text-(--red-700)">{error}</p> : null;

export const CampoValidado = ({ etiqueta, error, children }) => (
  <div data-error={error ? '' : undefined}>
    <FieldLabel>{etiqueta}</FieldLabel>
    {children}
    <MensajeDeCampo error={error} />
  </div>
);

export const AvisoFaltan = ({ total }) =>
  total > 0 ? (
    <p role="status" className="m-0 text-sm text-(--red-700)">
      {total === 1 ? 'Falta corregir 1 dato.' : `Falta corregir ${total} datos.`}
    </p>
  ) : null;
