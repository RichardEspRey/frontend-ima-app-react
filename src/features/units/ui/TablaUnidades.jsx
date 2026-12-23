import { useState } from "react"
import {
  Chip,
  IconButton,
  Menu,
  MenuItem,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from "../../../shared/ui/piezas"
import {
  DeleteOutline as DeleteOutlineIcon,
  EditOutlined as EditOutlinedIcon,
  MoreVert as MoreVertIcon,
  History as HistoryIcon,
} from "../../../shared/ui/iconos"

import { ESTADO_CONDUCTOR, estadoConductor } from "../../../entities/unit"
import { ChipCalificacion } from "../../../shared/ui"
import { EstadoDocumento } from "./EstadoDocumento"
import { COLOR } from "../../../shared/ui/tokens"
import { Paginacion, SIN_DATOS } from "../../../shared/ui"

const LARGO_MAXIMO_ENCABEZADO = 22

/**
 * El menú de acciones de un conductor.
 *
 * Un conductor no se borra: se da de baja, y por eso su acción vive en un menú
 * en lugar de en un botón de basura como en camiones y cajas.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.unidad El conductor de la fila.
 * @param {Function} props.onEditar Abre su expediente.
 * @param {Function} props.onDarDeBaja Abre el formulario de baja.
 * @param {Function} [props.onHistorial] Abre su historial; sin él no se ofrece.
 * @returns {object} El menú renderizado.
 */
function AccionesConductor({ unidad, onEditar, onDarDeBaja, onHistorial }) {
  const [ancla, setAncla] = useState(null)
  const cerrar = () => setAncla(null)

  return (
    <>
      <IconButton aria-label="Más acciones" size="small" onClick={(evento) => setAncla(evento.currentTarget)}>
        <MoreVertIcon />
      </IconButton>
      <Menu anchorEl={ancla} open={Boolean(ancla)} onClose={cerrar}>
        <MenuItem
          onClick={() => {
            cerrar()
            onEditar(unidad)
          }}
        >
          <EditOutlinedIcon sx={{ mr: 1, fontSize: "small" }} /> Editar
        </MenuItem>
        {onHistorial && (
          <MenuItem
            onClick={() => {
              cerrar()
              onHistorial(unidad)
            }}
          >
            <HistoryIcon sx={{ mr: 1, fontSize: "small" }} /> Historial
          </MenuItem>
        )}
        {estadoConductor(unidad) === ESTADO_CONDUCTOR.ACTIVO && (
          <MenuItem
            onClick={() => {
              cerrar()
              onDarDeBaja(unidad)
            }}
            sx={{ color: "error.main" }}
          >
            <DeleteOutlineIcon sx={{ mr: 1, fontSize: "small" }} /> Dar de baja
          </MenuItem>
        )}
      </Menu>
    </>
  )
}

/**
 * El contenido de una celda fija, según lo que declare la columna.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.columna La columna del descriptor.
 * @param {object} props.unidad La unidad de la fila.
 * @param {object} [props.calificacion] Su calificación de las encuestas, si la tiene.
 * @param {Function} [props.onVerCalificacion] Abre el detalle de la calificación.
 * @returns {object} La celda renderizada.
 */
function CeldaFija({ columna, unidad, calificacion, onVerCalificacion }) {
  if (columna.tipo === "calificacion") {
    return (
      <ChipCalificacion
        valor={calificacion?.calificacion}
        cantidad={calificacion?.evaluaciones}
        onClick={onVerCalificacion ? () => onVerCalificacion(unidad) : undefined}
      />
    )
  }

  if (columna.tipo === "estado") {
    const estado = estadoConductor(unidad)
    return (
      <Chip
        label={estado}
        color={estado === ESTADO_CONDUCTOR.ACTIVO ? "success" : "error"}
        size="small"
        variant="outlined"
        sx={{ fontWeight: 600 }}
      />
    )
  }

  const valor = unidad?.[columna.clave]
  if (columna.principal) {
    return (
      <Typography variant="body2" fontWeight={650} color={COLOR.TINTA}>
        {valor}
      </Typography>
    )
  }

  return <>{valor || "-"}</>
}

/**
 * La tabla del expediente de un tipo de unidad.
 *
 * Las columnas fijas las declara el descriptor del tipo; las demás salen de los
 * requisitos configurados, que cambian sin tocar código.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.descriptor El descriptor del tipo de unidad.
 * @param {Array} props.unidades Las unidades a listar, ya filtradas.
 * @param {Array} props.requisitos Los requisitos visibles, una columna cada uno.
 * @param {Function} props.onEditar Abre el expediente de una unidad.
 * @param {Function} [props.onEliminar] Borra una unidad; camiones y cajas.
 * @param {Function} [props.onDarDeBaja] Da de baja; solo conductores.
 * @param {Function} [props.onHistorial] Abre el historial de un conductor.
 * @param {Map.<number, object>} [props.calificaciones] Calificación de encuestas por id, para la columna `calificacion`.
 * @param {boolean} [props.fallo=false] Si la lista está vacía porque la carga falló.
 * @param {Function} [props.onVerCalificacion] Recibe la unidad cuyo chip de calificación se tocó.
 * @returns {object} La tabla renderizada.
 */
export function TablaUnidades({
  descriptor,
  fallo = false,
  unidades = [],
  requisitos = [],
  onEditar,
  onEliminar,
  onDarDeBaja,
  onHistorial,
  calificaciones,
  onVerCalificacion,
}) {
  const [pagina, setPagina] = useState(0)
  const [porPagina, setPorPagina] = useState(10)

  const ultimaPagina = Math.max(0, Math.ceil(unidades.length / porPagina) - 1)
  const paginaActual = Math.min(pagina, ultimaPagina)

  const visibles = unidades.slice(paginaActual * porPagina, paginaActual * porPagina + porPagina)
  const columnas = descriptor.columnas.length + requisitos.length + 1

  return (
    <Paper elevation={0} sx={{ border: `1px solid ${COLOR.BORDE}`, borderRadius: 3, overflow: "hidden" }}>
      <TableContainer fijarUltima sx={{ overflowX: "auto" }}>
        <Table size="small">
          <TableHead sx={{ bgcolor: COLOR.RELLENO }}>
            <TableRow>
              {descriptor.columnas.map((columna) => (
                <TableCell
                  key={columna.clave}
                  sx={{ fontWeight: 600, color: COLOR.TEXTO_SUAVE, minWidth: columna.ancho }}
                >
                  {columna.etiqueta}
                </TableCell>
              ))}
              {requisitos.map((requisito) => (
                <TableCell
                  key={requisito.key_name}
                  align="center"
                  sx={{ fontWeight: 600, color: COLOR.TEXTO_SUAVE, whiteSpace: "nowrap" }}
                >
                  <Tooltip title={requisito.label}>
                    <span>
                      {requisito.label.length > LARGO_MAXIMO_ENCABEZADO
                        ? `${requisito.label.slice(0, LARGO_MAXIMO_ENCABEZADO - 1)}…`
                        : requisito.label}
                    </span>
                  </Tooltip>
                </TableCell>
              ))}
              <TableCell align="center" sx={{ fontWeight: 600, color: COLOR.TEXTO_SUAVE, minWidth: 90 }}>
                Acciones
              </TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {visibles.map((unidad) => (
              <TableRow key={unidad[descriptor.campoId]} hover>
                {descriptor.columnas.map((columna) => (
                  <TableCell key={columna.clave}>
                    <CeldaFija
                      columna={columna}
                      unidad={unidad}
                      calificacion={calificaciones?.get(Number(unidad[descriptor.campoId]))}
                      onVerCalificacion={onVerCalificacion}
                    />
                  </TableCell>
                ))}

                {requisitos.map((requisito) => (
                  <TableCell key={requisito.key_name} align="center" sx={{ maxWidth: 100 }}>
                    <EstadoDocumento
                      requisito={requisito}
                      documento={unidad.docs?.[requisito.key_name]}
                    />
                  </TableCell>
                ))}

                <TableCell align="center" sx={{ whiteSpace: "nowrap" }}>
                  {descriptor.conBaja ? (
                    <AccionesConductor
                      unidad={unidad}
                      onEditar={onEditar}
                      onDarDeBaja={onDarDeBaja}
                      onHistorial={onHistorial}
                    />
                  ) : (
                    <>
                      <IconButton aria-label="Editar" size="small" color="primary" onClick={() => onEditar(unidad)}>
                        <EditOutlinedIcon />
                      </IconButton>
                      <IconButton aria-label="Eliminar"
                        size="small"
                        color="error"
                        onClick={() => onEliminar(unidad[descriptor.campoId])}
                      >
                        <DeleteOutlineIcon />
                      </IconButton>
                    </>
                  )}
                </TableCell>
              </TableRow>
            ))}

            {unidades.length === 0 && (
              <TableRow>
                <TableCell colSpan={columnas} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">{fallo ? SIN_DATOS : descriptor.etiquetas.vacio}</Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Paginacion
        pagina={paginaActual}
        porPagina={porPagina}
        total={unidades.length}
        onPagina={setPagina}
        onPorPagina={(cuantas) => { setPorPagina(cuantas); setPagina(0) }}
        tamanos={[10, 25, 50]}
      />
    </Paper>
  )
}
