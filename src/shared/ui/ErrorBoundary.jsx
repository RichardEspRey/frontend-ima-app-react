import { Component } from "react"
import { Box } from "./piezas"
import { RELLENO_PANTALLA } from "./tokens"
import { EstadoError } from "./EstadoError"
import { crearReporte } from "../lib/reporte"

const FALTA_ARCHIVO = /dynamically imported module|importing a module script|unable to preload/i

/**
 * Aísla el fallo de una pantalla para que no tumbe la aplicación entera.
 *
 * Sin esto, un error de render en cualquier módulo deja al usuario con la
 * ventana en blanco. En el navegador se puede recargar; en la app de escritorio
 * no hay barra de direcciones, así que la única salida es cerrar y volver a
 * abrir. Por eso se monta **dentro** del layout, alrededor del contenido de la
 * página: el menú y la cabecera sobreviven al fallo y se puede navegar a otro
 * lado sin reiniciar nada.
 *
 * Hay otros dos usos. Con `general` envuelve la app entera, para lo que falle fuera
 * de una pantalla (el menú, un proveedor); ahí la salida es recargar. Con `oculto`
 * envuelve algo accesorio, como la campana: si falla, desaparece y lo demás sigue.
 *
 * Si lo que falló fue bajar el archivo de la pantalla, el botón recarga la aplicación:
 * el navegador recuerda ese fallo y volver a montar la pantalla daría el mismo error.
 *
 * @example
 * <ErrorBoundary clave={location.pathname}>
 *   <Outlet />
 * </ErrorBoundary>
 */
export class ErrorBoundary extends Component {
  /**
   * Arranca sin error registrado.
   *
   * @param {object} props Propiedades del componente.
   */
  constructor(props) {
    super(props)
    this.state = { error: null, componentes: "", clave: props.clave, intentos: 0 }
  }

  /**
   * Pasa el componente a estado de error cuando un hijo lanza.
   *
   * @param {Error} error El error capturado.
   * @returns {object} El nuevo estado.
   */
  static getDerivedStateFromError(error) {
    return { error }
  }

  /**
   * Olvida el error cuando cambia la pantalla.
   *
   * Sin esto, un fallo en una pantalla dejaba el mensaje puesto para siempre:
   * el usuario navegaba a otro módulo y seguía viendo el error del anterior,
   * porque el componente que falló ya no está pero el estado sí. Es el fallo que
   * convierte "esta pantalla falló" en "la aplicación se rompió".
   *
   * @param {object} props Las props entrantes.
   * @param {object} estado El estado actual.
   * @returns {(object|null)} El estado corregido, o `null` si no cambia.
   */
  static getDerivedStateFromProps(props, estado) {
    if (props.clave !== estado.clave) {
      return { error: null, componentes: "", clave: props.clave, intentos: 0 }
    }
    return null
  }

  /**
   * Registra el fallo con su traza de componentes.
   *
   * @param {Error} error El error capturado.
   * @param {object} info Traza de componentes de React.
   * @returns {void}
   */
  componentDidCatch(error, info) {
    console.error("Fallo en la pantalla:", error, info?.componentStack)
    this.setState({ componentes: info?.componentStack ?? "" })
  }

  /**
   * Vuelve a montar la pantalla y cuenta el intento.
   *
   * @returns {void}
   */
  reintentar() {
    this.setState(({ intentos }) => ({ error: null, componentes: "", intentos: intentos + 1 }))
  }

  /**
   * Pinta el estado de error, o los hijos si todo va bien.
   *
   * @returns {object} El contenido renderizado.
   */
  render() {
    const { error, componentes, intentos } = this.state
    const { children, general, oculto, usuario } = this.props

    if (!error) return children
    if (oculto) return null

    const recarga = general || FALTA_ARCHIVO.test(error?.message ?? "")

    const reporte = crearReporte({
      error,
      componentes,
      usuario,
      pantalla: window.location.hash.replace(/^#/, ""),
    })

    return (
      <Box
        sx={{
          minHeight: general ? "100vh" : "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          p: RELLENO_PANTALLA,
        }}
      >
        <Box sx={{ width: "100%" }}>
          <EstadoError
            error={error}
            titulo={general ? "La aplicación dejó de responder" : "No se pudo mostrar esta pantalla"}
            mensaje={
              intentos > 0
                ? "El problema continúa. Copia el reporte y envíalo a soporte."
                : "Si tenías cambios sin guardar en esta pantalla, vuelve a capturarlos. Lo ya guardado no se afectó."
            }
            reporte={reporte}
            textoReintentar={recarga ? "Recargar la aplicación" : "Reintentar"}
            onReintentar={() => (recarga ? window.location.reload() : this.reintentar())}
            onInicio={() => {
              window.location.hash = "#/home"
              if (general) window.location.reload()
              else this.reintentar()
            }}
          />
        </Box>
      </Box>
    )
  }
}
