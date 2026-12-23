import { lazy } from "react"

const cargadores = []
let empezada = false

/**
 * Declara una pantalla que se carga la primera vez que se abre y que `precargarPantallas`
 * puede adelantar.
 *
 * @param {Function} cargar El `import()` de la pantalla.
 * @returns {object} El componente, para usarlo en una ruta.
 */
export function pantalla(cargar) {
  cargadores.push(cargar)
  return lazy(cargar)
}

/**
 * Trae el resto de las pantallas de una en una mientras la aplicación descansa.
 *
 * Así el arranque sigue siendo ligero y la primera visita a cada pantalla no espera.
 * Si una falla no pasa nada: se vuelve a pedir al abrirla.
 *
 * @returns {void}
 */
export function precargarPantallas() {
  if (empezada || typeof window.requestIdleCallback !== "function") return
  empezada = true
  const pendientes = [...cargadores]
  const siguiente = () => {
    const cargar = pendientes.shift()
    if (cargar) cargar().catch(() => {}).finally(() => window.requestIdleCallback(siguiente))
  }
  window.requestIdleCallback(siguiente)
}
