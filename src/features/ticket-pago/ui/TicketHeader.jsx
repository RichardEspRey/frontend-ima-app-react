import { Stack, Button } from "../../../shared/ui/piezas";
import {
  ArrowBack as ArrowBackIcon,
  Print as PrintIcon,
  CheckCircle as CheckCircleIcon,
} from "../../../shared/ui/iconos";

/**
 * Acciones del ticket de pago.
 *
 * @param {object} props Propiedades del componente.
 * @param {Function} props.onBack Regresa a pagos.
 * @param {Function} props.onPrint Genera el PDF.
 * @param {Function} props.onAuthorize Autoriza el pago.
 * @param {boolean} [props.autorizando] Si la autorización está en curso.
 * @returns {object} El componente renderizado.
 */
const TicketHeader = ({ onBack, onPrint, onAuthorize, autorizando = false }) => {
  return (
    <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
      <Button variant="outlined" color="inherit" startIcon={<ArrowBackIcon />} onClick={onBack}>
          Volver a pagos
      </Button>
      <Stack direction="row" spacing={2}>
          <Button variant="outlined" startIcon={<PrintIcon />} onClick={onPrint}>
              Imprimir PDF
          </Button>
          <Button variant="contained" color="success" startIcon={<CheckCircleIcon />} onClick={onAuthorize} disabled={autorizando}>
              {autorizando ? 'Autorizando…' : 'Autorizar pago'}
          </Button>
      </Stack>
    </Stack>
  );
};

export default TicketHeader;