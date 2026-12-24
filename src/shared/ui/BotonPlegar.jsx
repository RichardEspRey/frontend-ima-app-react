import { cn } from "./clases"
import { IconButton } from "./piezas"
import { ExpandMore as ExpandMoreIcon } from "./iconos"

/**
 * La flecha que pliega o abre una sección.
 *
 * @param {object} props Propiedades del componente.
 * @param {boolean} props.abierta Si la sección está abierta.
 * @param {Function} props.onClick Cambia el estado.
 * @param {string} props.que Qué se pliega, por ejemplo «la etapa 1».
 * @returns {object} El botón.
 */
export const BotonPlegar = ({ abierta, onClick, que }) => (
  <IconButton
    size="small"
    aria-expanded={abierta}
    aria-label={`${abierta ? "Plegar" : "Abrir"} ${que}`}
    title={abierta ? "Plegar" : "Abrir"}
    onClick={onClick}
  >
    <ExpandMoreIcon fontSize="small" className={cn("transition-transform duration-200", !abierta && "-rotate-90")} />
  </IconButton>
)
