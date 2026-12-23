import { Stack, Button } from "@/components/ui/piezas";
import { ArrowBack as ArrowBackIcon, Print as PrintIcon, CheckCircle as CheckCircleIcon } from '../ui/iconos';

const TicketHeader = ({ onBack, onPrint, onAuthorize }) => {
  return (
    <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
      <Button variant="outlined" color="inherit" startIcon={<ArrowBackIcon />} onClick={onBack}>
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