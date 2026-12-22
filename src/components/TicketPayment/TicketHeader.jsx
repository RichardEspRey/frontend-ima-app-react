import { Stack, Button } from "../../shared/ui/piezas";
import {
  ArrowBack as ArrowBackIcon,
  Print as PrintIcon,
  CheckCircle as CheckCircleIcon,
} from "../../shared/ui/iconos";

const TicketHeader = ({ onBack, onPrint, onAuthorize }) => {
  return (
    <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
      <Button startIcon={<ArrowBackIcon />} onClick={onBack} sx={{ color: 'text.secondary' }}>
          Volver a pagos
      </Button>
      <Stack direction="row" spacing={2}>
          <Button variant="outlined" startIcon={<PrintIcon />} onClick={onPrint}>
              Imprimir PDF
          </Button>
          <Button variant="contained" color="success" startIcon={<CheckCircleIcon />} onClick={onAuthorize}>
              Autorizar pago
          </Button>
      </Stack>
    </Stack>
  );
};

export default TicketHeader;