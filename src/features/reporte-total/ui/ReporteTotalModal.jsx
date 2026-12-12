import { useState } from "react"
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableRow,
  TextField,
  Typography,
} from "@mui/material"
import SearchIcon from "@mui/icons-material/Search"
import ArrowBackIcon from "@mui/icons-material/ArrowBack"
import KeyboardArrowRightIcon from "@mui/icons-material/KeyboardArrowRight"
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown"

import { fechaLarga, rangoReporteValido, totalesReporte, useReporteTotal } from "../../../entities/report"
import { COLOR } from "../../../shared/ui/tokens"

const AZUL_ENCABEZADO = "#b8cce4"
const AZUL_FILA_A = "#dbe5f1"
const AZUL_FILA_B = "#c5d6ea"

const dinero = (v) =>
  new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(v || 0))

function Fila({ concepto, detalle, total, negritas, sangria = 0, cebra, expandible, abierta, onClick }) {
  const celda = {
    py: 0.4,
    px: 1,
    fontSize: "0.85rem",
    fontWeight: negritas ? 700 : 400,
    borderBottom: `1px solid ${COLOR.BLANCO}`,
    bgcolor: cebra ? AZUL_FILA_B : AZUL_FILA_A,
  }
  const Flecha = abierta ? KeyboardArrowDownIcon : KeyboardArrowRightIcon
  return (
    <TableRow
      onClick={expandible ? onClick : undefined}
      sx={expandible ? { cursor: "pointer", "&:hover td": { filter: "brightness(0.96)" } } : undefined}
    >
      <TableCell sx={{ ...celda, pl: 1 + sangria * 2, borderRight: `1px solid ${COLOR.BLANCO}` }}>
        <Box component="span" sx={{ display: "inline-flex", alignItems: "center" }}>
          {expandible && <Flecha sx={{ fontSize: "1rem", mr: 0.5, ml: -2.5 }} />}
          {concepto}
        </Box>
      </TableCell>
      <TableCell align="right" sx={{ ...celda, width: 150, borderRight: `1px solid ${COLOR.BLANCO}` }}>
        {detalle !== null && detalle !== undefined ? dinero(detalle) : ""}
      </TableCell>
      <TableCell align="right" sx={{ ...celda, width: 150 }}>
        {total !== null && total !== undefined ? dinero(total) : ""}
      </TableCell>
    </TableRow>
  )
}

function Separador() {
  return (
    <TableRow>
      <TableCell colSpan={3} sx={{ py: 0.5, bgcolor: AZUL_FILA_A, borderBottom: `1px solid ${COLOR.BLANCO}` }} />
    </TableRow>
  )
}

function filasDeGastos(lista, subtotal) {
  if (lista.length === 0) return <Fila concepto="Sin conceptos" detalle={0} total={subtotal} sangria={1} />
  return lista.map((g, i) => (
    <Fila
      key={`${g.concepto}-${i}`}
      concepto={g.concepto}
      detalle={g.monto}
      total={i === lista.length - 1 ? subtotal : null}
      sangria={1}
      cebra={i % 2 === 1}
    />
  ))
}

function filasDeAdministracion(tipos, subtotal, abiertas, alternar) {
  if (tipos.length === 0) return <Fila concepto="Sin conceptos" detalle={0} total={subtotal} sangria={1} />
  let cebra = false
  const filas = []
  tipos.forEach((tipo, i) => {
    const llaveTipo = `t-${tipo.id}`
    const categorias = tipo.categorias ?? []
    cebra = !cebra
    filas.push(
      <Fila
        key={llaveTipo}
        concepto={tipo.concepto}
        detalle={tipo.monto}
        total={i === tipos.length - 1 ? subtotal : null}
        sangria={1}
        cebra={cebra}
        expandible={categorias.length > 0}
        abierta={abiertas.has(llaveTipo)}
        onClick={() => alternar(llaveTipo)}
      />,
    )
    if (!abiertas.has(llaveTipo)) return
    categorias.forEach((categoria) => {
      const llaveCategoria = `c-${categoria.id}`
      const subcategorias = categoria.subcategorias ?? []
      cebra = !cebra
      filas.push(
        <Fila
          key={llaveCategoria}
          concepto={categoria.concepto}
          detalle={categoria.monto}
          sangria={2}
          cebra={cebra}
          expandible={subcategorias.length > 0}
          abierta={abiertas.has(llaveCategoria)}
          onClick={() => alternar(llaveCategoria)}
        />,
      )
      if (!abiertas.has(llaveCategoria)) return
      subcategorias.forEach((sub) => {
        cebra = !cebra
        filas.push(<Fila key={`s-${sub.id}`} concepto={sub.concepto} detalle={sub.monto} sangria={3} cebra={cebra} />)
      })
    })
  })
  return filas
}

/**
 * El estado de resultados de un rango de fechas, en dos pasos: elegir fechas y ver el reporte.
 *
 * Los gastos de administración se despliegan por tipo → categoría → subcategoría.
 * Portado de `ReporteTotalModal` de main 1.6.6.
 *
 * @param {object} props Propiedades del componente.
 * @param {boolean} props.open Si se ve.
 * @param {Function} props.onClose Cierra el diálogo.
 * @returns {object} El diálogo.
 */
export function ReporteTotalModal({ open, onClose }) {
  const anio = new Date().getFullYear()
  const [desde, setDesde] = useState(`${anio}-01-01`)
  const [hasta, setHasta] = useState(`${anio}-12-31`)
  const [consultado, setConsultado] = useState(null)
  const [abiertas, setAbiertas] = useState(() => new Set())
  const reporte = useReporteTotal(consultado)

  const valido = rangoReporteValido(desde, hasta)
  const cargando = reporte.isFetching

  const cerrar = () => {
    setConsultado(null)
    onClose()
  }

  const consultar = () => {
    if (!valido || cargando) return
    setAbiertas(new Set())
    setConsultado({ desde, hasta })
  }

  const alternar = (llave) =>
    setAbiertas((previas) => {
      const siguientes = new Set(previas)
      if (siguientes.has(llave)) siguientes.delete(llave)
      else siguientes.add(llave)
      return siguientes
    })

  if (!consultado || !reporte.data) {
    return (
      <Dialog open={open} onClose={cerrar} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Reporte total</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            <TextField
              label="Desde"
              type="date"
              size="small"
              value={desde}
              onChange={(e) => setDesde(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <TextField
              label="Hasta"
              type="date"
              size="small"
              value={hasta}
              onChange={(e) => setHasta(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
              error={Boolean(desde && hasta) && !valido}
              helperText={desde && hasta && !valido ? 'Debe ser igual o posterior a "Desde".' : " "}
            />
            {reporte.error && <Alert severity="error">{reporte.error.message}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={cerrar}>Cancelar</Button>
          <Button
            variant="contained"
            startIcon={cargando ? <CircularProgress size={16} color="inherit" /> : <SearchIcon />}
            onClick={consultar}
            disabled={!valido || cargando}
          >
            {cargando ? "Consultando…" : "Consultar"}
          </Button>
        </DialogActions>
      </Dialog>
    )
  }

  const datos = reporte.data
  const totales = totalesReporte(datos)

  return (
    <Dialog open={open} onClose={cerrar} maxWidth="md" fullWidth>
      <DialogTitle sx={{ fontWeight: 700 }}>Reporte total</DialogTitle>
      <DialogContent dividers>
        <Box sx={{ maxWidth: 640, mx: "auto" }}>
          <Box sx={{ bgcolor: AZUL_ENCABEZADO, textAlign: "center", py: 0.75 }}>
            <Typography fontWeight={700} fontSize="0.95rem">
              IMA Express
            </Typography>
            <Typography fontWeight={700} fontSize="0.9rem">
              Estado de Resultados del {fechaLarga(consultado.desde)} al {fechaLarga(consultado.hasta)}
            </Typography>
          </Box>
          <Box sx={{ bgcolor: AZUL_FILA_A, textAlign: "center", py: 0.25, borderTop: `1px solid ${COLOR.BLANCO}` }}>
            <Typography fontSize="0.85rem">Estado de Resultados Analítico</Typography>
          </Box>
          <Table size="small">
            <TableBody>
              <Separador />
              <Fila concepto="Ventas Totales" total={datos.ventas_totales} negritas />
              <Separador />
              <Fila concepto="Gastos de Operación" negritas cebra />
              {filasDeGastos(datos.gastos_operacion, totales.operacion)}
              <Separador />
              <Fila concepto="Gastos de Administración" negritas cebra />
              {filasDeAdministracion(datos.gastos_administracion, totales.administracion, abiertas, alternar)}
              <Separador />
              <Fila concepto="Utilidad de operación" total={totales.utilidad} negritas cebra />
            </TableBody>
          </Table>
        </Box>
      </DialogContent>
      <DialogActions sx={{ justifyContent: "space-between" }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => setConsultado(null)}>
          Cambiar fechas
        </Button>
        <Button onClick={cerrar}>Cerrar</Button>
      </DialogActions>
    </Dialog>
  )
}
