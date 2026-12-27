import { ESTADO_LLANTA, diasDeUso, formatoFechaCambio, formatoMillas } from "../../../entities/tire"
import { contar } from "../../../shared/lib/plural"
import {
  CELL_MUTED_SX, CELL_STRONG_SX, CHIP_DANGER_SX, CHIP_NEUTRO_SX, CHIP_OK_SX, CHIP_WARN_SX, DataTable, GHOST_BTN_SX, SIN_DATOS,
} from "../../../shared/ui"
import { TireRepairOutlined as LlantaIcon } from "../../../shared/ui/iconos"
import { Button, Chip } from "../../../shared/ui/piezas"
import { Estado } from "../../../shared/ui/Estado"

const NUMERO_SX = { fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }
const BOTON_FILA_SX = { ...GHOST_BTN_SX, px: 1.5, py: 0.4, fontSize: "0.78rem" }

const ESTADOS = {
  [ESTADO_LLANTA.EN_RANGO]: { forma: "bien", texto: () => "En rango" },
  [ESTADO_LLANTA.PROXIMA]: { forma: "alerta", texto: (n) => contar(n, "próxima a cambio", "próximas a cambio") },
  [ESTADO_LLANTA.POR_CAMBIAR]: { forma: "error", texto: (n) => `${n} por cambiar` },
  [ESTADO_LLANTA.SIN_REGISTRO]: { forma: "espera", texto: (n) => `${n} sin registro` },
}

const columnasDe = (onVerEsquema) => [
  { id: "unidad", label: "Unidad", sx: CELL_STRONG_SX, render: (fila) => fila.unidad.unidad },
  { id: "antiguo", label: "Cambio más antiguo", render: (fila) => (fila.antiguo ? `Llanta L${fila.antiguo.posicion}` : "—") },
  { id: "fecha", label: "Fecha", sx: { ...CELL_MUTED_SX, ...NUMERO_SX }, render: (fila) => formatoFechaCambio(fila.antiguo?.fecha) },
  { id: "dias", label: "Días de uso", align: "right", sx: { ...CELL_MUTED_SX, ...NUMERO_SX }, render: (fila) => diasDeUso(fila.antiguo?.fecha) ?? "—" },
  { id: "millas", label: "Millas", align: "right", sx: { ...CELL_STRONG_SX, ...NUMERO_SX }, render: (fila) => formatoMillas(fila.antiguo?.millas) },
  {
    id: "estado",
    label: "Estado de las llantas",
    render: (fila) => <Estado forma={ESTADOS[fila.estado].forma}>{ESTADOS[fila.estado].texto(fila.cantidad)}</Estado>,
  },
  {
    id: "acciones",
    label: "Acciones",
    align: "right",
    render: (fila) => (
      <Button variant="outlined" startIcon={<LlantaIcon fontSize="small" />} onClick={() => onVerEsquema(fila.id)} sx={BOTON_FILA_SX}>
        Ver esquema
      </Button>
    ),
  },
]

/**
 * Una fila por unidad, con su cambio más antiguo y el estado de sus llantas.
 *
 * @param {object} props Propiedades del componente.
 * @param {Array.<object>} props.filas Lo que devuelve `filasDeLlantas`.
 * @param {boolean} [props.cargando] Si los datos vienen en camino.
 * @param {boolean} [props.fallo] Si la carga falló; cambia lo que dice la tabla vacía.
 * @param {Function} props.onVerEsquema Recibe el id de la unidad.
 * @returns {object} La tabla renderizada.
 */
export function TablaLlantas({ filas, cargando, fallo, onVerEsquema }) {
  return (
    <DataTable
      filas={filas}
      porPagina={25}
      columnas={columnasDe(onVerEsquema)}
      cargando={cargando}
      vacio={fallo ? SIN_DATOS : "No hay unidades registradas."}
    />
  )
}
