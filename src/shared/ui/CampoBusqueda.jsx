import { InputAdornment, TextField } from "./piezas"
import { Search as SearchIcon } from "./iconos"

/**
 * El campo para buscar dentro de una lista.
 *
 * @param {object} props Propiedades del componente.
 * @param {string} props.etiqueta Qué se busca; es el texto de ayuda y el nombre accesible.
 * @param {string} props.valor Lo escrito.
 * @param {Function} props.onCambio Recibe el texto nuevo.
 * @param {number} [props.ancho] Ancho en píxeles.
 * @returns {object} El campo.
 */
export const CampoBusqueda = ({ etiqueta, valor, onCambio, ancho = 260 }) => (
  <TextField
    size="small"
    placeholder={etiqueta}
    value={valor}
    onChange={(evento) => onCambio(evento.target.value)}
    inputProps={{ "aria-label": etiqueta }}
    InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }}
    sx={{ width: ancho, maxWidth: "100%" }}
  />
)
