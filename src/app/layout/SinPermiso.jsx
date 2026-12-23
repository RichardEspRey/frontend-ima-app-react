import { useNavigate } from "react-router-dom"
import { Boton } from "../../shared/ui/controles/boton"

/**
 * Lo que se ve al abrir una pantalla sin tener su permiso.
 *
 * @returns {object} El aviso con el regreso a Inicio.
 */
export function SinPermiso() {
  const navigate = useNavigate()
  return (
    <div role="alert" className="flex flex-col items-center px-6 py-20 text-center">
      <h1 className="text-lg font-semibold text-fg">No tienes acceso a esta pantalla</h1>
      <p className="mt-1 mb-5 max-w-md text-sm text-fg-subtle">
        Si la necesitas para tu trabajo, pide el permiso a un administrador.
      </p>
      <Boton variant="contorno" onClick={() => navigate("/home")}>Ir a Inicio</Boton>
    </div>
  )
}
