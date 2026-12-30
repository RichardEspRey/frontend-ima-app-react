import { Alert, Button } from './piezas';

export const CargaFallida = ({ que, hayDatos, onReintentar, cargando }) => (
  <Alert severity="error" sx={{ mb: 2 }} action={<Button size="small" disabled={cargando} onClick={onReintentar}>Reintentar</Button>}>
    {hayDatos ? `No se pudieron actualizar ${que}. Lo que ves puede estar atrasado.` : `No se pudieron cargar ${que}.`}
  </Alert>
);
