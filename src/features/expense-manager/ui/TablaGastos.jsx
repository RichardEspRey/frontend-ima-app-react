import {
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  Tooltip,
  Typography,
} from "../../../shared/ui/piezas"

import { esGastoDeMantenimiento } from "../../../entities/service-order"
import GastoRow from "./GastoRow"
import {
  HEADER_CELL_SX,
  HEADER_ROW_SX,
} from "../estilos"
import { COLOR } from "../../../shared/ui/tokens"
import { SIN_DATOS, FilasEsqueleto, Paginacion } from "../../../shared/ui"

const COLUMNAS = [
  { campo: "id_gasto", etiqueta: "Gasto #" },
  { campo: "tipo", etiqueta: "Tipo de gasto" },
  { campo: "fecha_gasto", etiqueta: "Fecha" },
  { campo: "pais", etiqueta: "País" },
  { campo: "usd", etiqueta: "Total (USD)", align: "right" },
  { campo: "mxn", etiqueta: "Total (MXN)", align: "right" },
  { campo: "created_name", etiqueta: "Creado por" },
  { campo: "updated_name", etiqueta: "Editado por" },
]

const SIGUIENTE = { asc: "Ordenar descendente", desc: "Quitar orden" }

/**
 * Una cabecera por la que se puede ordenar.
 *
 * El ciclo es ascendente, descendente y de vuelta al orden original: quitar el
 * orden es tan útil como ponerlo cuando la lista viene de la base ordenada por
 * fecha de captura.
 *
 * @param {object} props Propiedades del componente.
 * @param {string} props.campo La columna.
 * @param {string} props.etiqueta Su nombre.
 * @param {object} props.orden El orden actual, `{campo, dir}`.
 * @param {Function} props.onOrdenar Recibe la columna que se tocó.
 * @param {string} [props.align='left'] Alineación del texto.
 * @returns {object} La cabecera renderizada.
 */
function CeldaOrdenable({ campo, etiqueta, orden, onOrdenar, align = "left" }) {
  const activa = orden.campo === campo
  const ayuda = activa ? SIGUIENTE[orden.dir] : "Ordenar ascendente"

  return (
    <TableCell
      sx={{ ...HEADER_CELL_SX, textAlign: align }}
      sortDirection={activa ? orden.dir : false}
    >
      <Tooltip title={ayuda} enterDelay={600}>
        <TableSortLabel
          active={activa}
          direction={activa ? orden.dir : "asc"}
          onClick={() => onOrdenar(campo)}
          sx={{
            color: "inherit !important",
            whiteSpace: "nowrap",
            "& .ImaTableSortLabel-icon": {
              color: `${COLOR.APAGADO} !important`,
              width: 0,
              mx: 0,
              overflow: "hidden",
            },
            "&.Ima-active .ImaTableSortLabel-icon": { width: 18, ml: "4px" },
          }}
        >
          {etiqueta}
        </TableSortLabel>
      </Tooltip>
    </TableCell>
  )
}

/**
 * La tabla de gastos, ordenable. Lo que suman va en la barra de filtros.
 *
 * @param {object} props Propiedades del componente.
 * @param {Array} props.gastos Los gastos de la página actual.
 * @param {number} props.total Cuántos hay tras filtrar.
 * @param {boolean} props.cargando Si se están pidiendo.
 * @param {boolean} [props.fallo=false] Si la lista está vacía porque la carga falló.
 * @param {object} props.orden El orden actual.
 * @param {Function} props.onOrdenar Recibe la columna que se tocó.
 * @param {object} props.paginacion Página, tamaño y sus manejadores.
 * @param {number} props.mxnRate El tipo de cambio del día.
 * @param {boolean} props.puedeEliminar Si la sesión puede borrar gastos.
 * @param {Function} props.onEliminado Se llama al borrar uno.
 * @param {Set.<string>} [props.idsConSolicitud] Gastos con solicitud de eliminación pendiente.
 * @param {Function} [props.onSolicitar] Abre la solicitud de eliminación de un gasto.
 * @param {Function} [props.onHistorial] Abre el historial de un gasto; sin él no se ofrece.
 * @param {Map.<string, Array.<number>>} [props.ordenesPorGasto] Las órdenes de servicio de cada gasto.
 * @param {Function} [props.onCrearOrden] Levanta la orden de un gasto de Mantenimiento.
 * @returns {object} La tabla renderizada.
 */
export function TablaGastos({
  gastos = [],
  total,
  cargando,
  fallo = false,
  orden,
  onOrdenar,
  paginacion,
  mxnRate,
  puedeEliminar,
  onEliminado,
  idsConSolicitud,
  onSolicitar,
  onHistorial,
  ordenesPorGasto,
  onCrearOrden,
}) {
  const columnas = COLUMNAS.length + 2

  return (
    <Paper elevation={0} sx={{ border: `1px solid ${COLOR.BORDE}`, borderRadius: 2, overflow: "hidden" }}>
      <TableContainer fijarUltima>
        <Table size="small">
          <TableHead>
            <TableRow sx={HEADER_ROW_SX}>
              <TableCell sx={HEADER_CELL_SX} />
              {COLUMNAS.map((columna) => (
                <CeldaOrdenable
                  key={columna.campo}
                  campo={columna.campo}
                  etiqueta={columna.etiqueta}
                  orden={orden}
                  onOrdenar={onOrdenar}
                  align={columna.align}
                />
              ))}
              <TableCell align="right" sx={HEADER_CELL_SX}>Acciones</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {cargando ? (
              <FilasEsqueleto columnas={columnas} />
            ) : gastos.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columnas} align="center" sx={{ py: 6 }}>
                  <Typography variant="body2" color={COLOR.APAGADO} fontWeight={600}>
                    {fallo ? SIN_DATOS : "No se encontraron gastos."}
                  </Typography>
                  {!fallo && (
                    <Typography variant="caption" color={COLOR.TENUE}>
                      Ajusta los filtros o registra un nuevo gasto.
                    </Typography>
                  )}
                </TableCell>
              </TableRow>
            ) : (
              gastos.map((gasto) => (
                <GastoRow
                  key={gasto.id_gasto}
                  gasto={gasto}
                  mxnRate={mxnRate}
                  puedeEliminar={puedeEliminar}
                  onEliminado={onEliminado}
                  puedeSolicitar
                  solicitudPendiente={idsConSolicitud?.has(String(gasto.id_gasto)) ?? false}
                  onSolicitar={onSolicitar}
                  onHistorial={onHistorial}
                  ordenes={ordenesPorGasto?.get(String(gasto.id_gasto))}
                  onCrearOrden={esGastoDeMantenimiento(gasto) ? onCrearOrden : undefined}
                />
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Paginacion
        pagina={paginacion.pagina}
        porPagina={paginacion.porPagina}
        total={total}
        onPagina={paginacion.onPaginaChange}
        onPorPagina={paginacion.onPorPaginaChange}
        sinMarco
        tamanos={[10, 20, 50, 100]}
      />
    </Paper>
  )
}
