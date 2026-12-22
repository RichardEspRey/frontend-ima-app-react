import { createContext } from "react"

/**
 * Si hay una versión nueva lista para instalar. La pone `App` y la lee el menú
 * lateral para mostrar el botón de actualizar.
 */
export const UpdateContext = createContext({ updateDisponible: false })
