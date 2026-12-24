import React, { useEffect, useState, useCallback } from "react";
import {
  Modal,
  Box,
  Typography,
  IconButton,
  Button,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
} from "../../../shared/ui/piezas";
import { Close as CloseIcon } from "../../../shared/ui/iconos";
import { AvisoCarga, BloqueEsqueleto } from "../../../shared/ui";
import { TIPO_REGISTRO, obtenerRegistros } from "../../../entities/expense";
import { Paginacion, usePaginacion } from "../../../shared/ui";

const modalStyle = {
  position: "absolute",
  top: "50%",
  left: "50%",
  transform: "translate(-50%, -50%)",
  width: "600px",
  bgcolor: "var(--surface)",
  boxShadow: 24,
  p: 3,
  borderRadius: "10px",
  maxHeight: "80vh",
  overflowY: "auto",
};

/**
 * Lista de los gastos registrados en un viaje.
 *
 * @param {object} props Propiedades del componente.
 * @param {boolean} props.open Si se muestra.
 * @param {Function} props.onClose Cierra la ventana.
 * @param {string} props.tripId El viaje.
 * @returns {object} El componente renderizado.
 */
const GastosModal = ({ open, onClose, tripId }) => {
  const [loading, setLoading] = useState(true);
  const [gastos, setGastos] = useState([]);
  const [fallo, setFallo] = useState(null);

  const fetchGastos = useCallback(async () => {
    try {
      setLoading(true);

      setGastos(await obtenerRegistros({ tipo: TIPO_REGISTRO.GASTO, tripId }));
      setFallo(null);

    } catch (error) {
      setGastos([]);
      setFallo(error);
    } finally {
      setLoading(false);
    }
  }, [tripId]);

  useEffect(() => {
    if (open) fetchGastos();
  }, [open, fetchGastos]);

  const paginas = usePaginacion(gastos);

  return (
    <Modal open={open} onClose={onClose}>
      <Box sx={modalStyle}>

        <Box sx={{ display: "flex", justifyContent: "space-between", mb: 2 }}>
          <Typography variant="h6" fontWeight={600}>
            Gastos del viaje
          </Typography>

          <IconButton aria-label="Cerrar" onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </Box>

        {loading ? (
          <BloqueEsqueleto alto={200} conTitulo={false} />
        ) : fallo ? (
          <AvisoCarga error={fallo} que="los gastos" hayDatos={false} onReintentar={fetchGastos} />
        ) : gastos.length === 0 ? (
          <Typography>No hay registros de gastos.</Typography>
        ) : (
          <>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell><strong>Tipo de gasto</strong></TableCell>
                <TableCell><strong>Monto</strong></TableCell>
                <TableCell><strong>Fecha</strong></TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {paginas.visibles.map((g) => (
                <TableRow key={g.id}>
                  <TableCell>{g.tipo_gasto}</TableCell>
                  <TableCell>${g.monto}</TableCell>
                  <TableCell>{g.fecha}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Paginacion {...paginas.props} sinMarco soloSiHaceFalta />
          </>
        )}

        <Box sx={{ textAlign: "right", mt: 3 }}>
          <Button variant="outlined" onClick={onClose}>
            Cerrar
          </Button>
        </Box>
      </Box>
    </Modal>
  );
};

export default GastosModal;
