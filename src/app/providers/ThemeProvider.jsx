import { AnfitrionAvisos } from "../../shared/ui/avisos/AnfitrionAvisos"
import { ProveedorTooltip } from "../../shared/ui/controles/tooltip"

/**
 * Pone al alcance de todo el árbol lo que el diseño necesita una sola vez.
 *
 * El tema no va aquí: son variables de CSS que cambian con `data-theme` en
 * `<html>`, así que no hace falta repintar React para cambiar de claro a oscuro.
 * Lo que sí va es `ProveedorTooltip`, que coordina los tiempos de las ayudas, y
 * `AnfitrionAvisos`, que pinta lo que `notify` encola. Este último va por fuera
 * del enrutador para que un aviso sobreviva a un cambio de pantalla y para que
 * exista aunque la pantalla se haya caído.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.children El árbol de la aplicación.
 * @returns {object} El árbol envuelto.
 */
export function ThemeProvider({ children }) {
  return (
    <ProveedorTooltip>
      <AnfitrionAvisos />
      {children}
    </ProveedorTooltip>
  )
}
