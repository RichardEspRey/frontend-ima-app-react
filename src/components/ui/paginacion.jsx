import { Box, TablePagination } from '@/components/ui/piezas';
import { PAGINATION_BOX_SX, PAGINATION_SX } from '@/styles/estilosTabla';

export const Paginacion = ({ pagina, porPagina, total, tamanos, onPagina, onPorPagina, sinMarco = false }) => {
  if (total <= tamanos[0]) return null;
  return (
    <Box sx={sinMarco ? undefined : PAGINATION_BOX_SX}>
      <TablePagination
        component="div"
        count={total}
        page={pagina}
        rowsPerPage={porPagina}
        onPageChange={(_, nueva) => onPagina(nueva)}
        onRowsPerPageChange={(e) => onPorPagina(Number(e.target.value))}
        rowsPerPageOptions={tamanos}
        labelRowsPerPage="Filas por página"
        sx={PAGINATION_SX}
      />
    </Box>
  );
};
