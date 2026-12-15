import { keyframes } from "@mui/material"

/**
 * La curva de las animaciones de la app: arranca rápido y se asienta suave.
 * Es la misma de las tarjetas de Inicio.
 *
 * @type {string}
 */
export const CURVA_SUAVE = "cubic-bezier(0.22, 1, 0.36, 1)"

/**
 * Cuánto tarda cada bloque en entrar.
 *
 * @type {number}
 */
export const DURACION_ENTRADA_MS = 420

/**
 * Cuánto espera cada bloque después del anterior.
 *
 * @type {number}
 */
export const PASO_ESCALONADO_MS = 45

/**
 * A partir de cuántos bloques ya no se espera más: los que siguen entran juntos.
 *
 * @type {number}
 */
export const BLOQUES_ESCALONADOS = 8

const entrarPantalla = keyframes`
  from { opacity: 0; transform: translateY(10px); }
  to   { opacity: 1; transform: none; }
`

const BLOQUES = "& > * > *"

/**
 * La entrada de una pantalla: sus bloques aparecen uno tras otro con un
 * desvanecido y un desplazamiento corto.
 *
 * Se pone una sola vez en el contenedor del layout, con `key={pathname}` para que
 * se repita al cambiar de pantalla. Anima los hijos del elemento raíz de la
 * pantalla, así que ninguna pantalla tiene que hacer nada. Termina sin `transform`
 * (`backwards`), así que no afecta `sticky` ni `fixed` después de entrar, y se
 * apaga con «reducir movimiento» del sistema.
 *
 * @type {object}
 */
export const ENTRADA_PANTALLA_SX = {
  [BLOQUES]: { animation: `${entrarPantalla} ${DURACION_ENTRADA_MS}ms ${CURVA_SUAVE} backwards` },
  ...Object.fromEntries(
    Array.from({ length: BLOQUES_ESCALONADOS }, (_, i) => [
      `& > * > *:nth-child(${i + 1})`,
      { animationDelay: `${i * PASO_ESCALONADO_MS}ms` },
    ]),
  ),
  [`& > * > *:nth-child(n+${BLOQUES_ESCALONADOS + 1})`]: {
    animationDelay: `${BLOQUES_ESCALONADOS * PASO_ESCALONADO_MS}ms`,
  },
  "@media (prefers-reduced-motion: reduce)": { [BLOQUES]: { animation: "none" } },
}
