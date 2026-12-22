/**
 * La paleta de la aplicación.
 *
 * Cada nombre apunta a una variable de `hojas/tema.css`, y por eso el modo oscuro
 * no necesita nada de quien la usa: la variable cambia de valor y la pantalla la
 * sigue. Un color escrito a mano se queda claro en modo oscuro.
 *
 * Los nombres dicen para qué sirve el color, no cuál es. Tres se confunden:
 *
 * - `BLANCO` es la superficie de una tarjeta; en modo oscuro es gris oscuro.
 *   Para el texto sobre un fondo de color se usa `SOBRE_COLOR`.
 * - `EXITO`, `PELIGRO`, `AVISO` e `INFO` son para texto e iconos, y en modo oscuro
 *   se aclaran. Para rellenar un botón se usa su versión `_SOLIDO`.
 * - `TINTA` es texto. El fondo de lo que se pulsa es `ACCION`.
 *
 * Fuera de la pantalla (PDF, marcadores de mapa) no hay modo oscuro: ahí se usa
 * {@link COLOR_FIJO}.
 *
 * @readonly
 */
export const COLOR = {
  TINTA: "var(--fg)",
  TINTA_CLARA: "var(--fg-2)",
  TEXTO: "var(--fg-2)",
  TEXTO_SUAVE: "var(--fg-muted)",
  APAGADO: "var(--fg-subtle)",
  TENUE: "var(--fg-subtle)",
  BORDE_FUERTE: "var(--line-strong)",
  BORDE: "var(--line)",
  RELLENO: "var(--surface-3)",
  LIENZO: "var(--surface-2)",
  CABECERA: "var(--surface-2)",
  BLANCO: "var(--surface)",
  FONDO: "var(--bg)",
  SOBRE_COLOR: "#ffffff",

  ACCION: "var(--accion)",
  ACCION_HOVER: "var(--accion-hover)",
  ACCION_SUAVE: "var(--accion-suave)",
  ENLACE: "var(--marca-texto)",

  EXITO: "var(--green-700)",
  EXITO_FONDO: "var(--green-50)",
  EXITO_BORDE: "var(--green-200)",
  EXITO_SOLIDO: "#15803d",

  PELIGRO: "var(--red-700)",
  PELIGRO_FONDO: "var(--red-50)",
  PELIGRO_BORDE: "var(--red-200)",
  PELIGRO_SOLIDO: "var(--peligro)",

  AVISO: "var(--amber-700)",
  AVISO_FONDO: "var(--amber-50)",
  AVISO_BORDE: "var(--amber-200)",
  AVISO_SOLIDO: "#b45309",

  INFO: "var(--blue-700)",
  INFO_FONDO: "var(--blue-50)",
  INFO_BORDE: "var(--blue-200)",
  INFO_SOLIDO: "#1d4ed8",
}

/**
 * Los mismos colores con valor fijo, para lo que no vive en la hoja de estilos:
 * los marcadores y trazos de un mapa, que van sobre un fondo claro, y los PDF.
 *
 * @readonly
 */
export const COLOR_FIJO = {
  TINTA: "#0f172a",
  APAGADO: "#64748b",
  BLANCO: "#ffffff",
  EXITO: "#15803d",
  PELIGRO: "#b91c1c",
  AVISO: "#b45309",
  INFO: "#1d4ed8",
}

/**
 * Tintes para categorías: cuando el color es información y no decoración.
 *
 * Un chip de "Refacciones" y uno de "Consumibles" tienen que distinguirse a
 * simple vista; unificarlos al color de marca borraría el dato. Lo que sí se
 * unifica es la *forma* del tinte —fondo claro, texto, borde, acento y un
 * `solido` para rellenar con texto blanco encima—.
 *
 * @readonly
 */
export const TINTE = {
  INDIGO: { fondo: "var(--indigo-50)", texto: "var(--indigo-700)", borde: "var(--indigo-100)", acento: "var(--indigo-500)", solido: "#4338ca" },
  TEAL: { fondo: "var(--teal-50)", texto: "var(--teal-700)", borde: "var(--teal-200)", acento: "var(--teal-500)", solido: "#0f766e" },
  VIOLETA: { fondo: "var(--violet-50)", texto: "var(--violet-700)", borde: "var(--violet-200)", acento: "var(--violet-500)", solido: "#6d28d9" },
  AMBAR: { fondo: "var(--amber-50)", texto: "var(--amber-700)", borde: "var(--amber-200)", acento: "var(--amber-500)", solido: "#b45309" },
  NARANJA: { fondo: "var(--orange-50)", texto: "var(--orange-700)", borde: "var(--orange-200)", acento: "var(--orange-600)", solido: "#c2410c" },
}

/**
 * La paleta de series para las gráficas.
 *
 * Va aparte de `COLOR` a propósito. Antes las series usaban los colores de
 * estado —`COLOR.AVISO` para "Total Pagado"—, y eso confunde: el ámbar significa
 * "atención" en toda la app, y una barra de cobranza no es una advertencia. Aquí
 * el color solo distingue una serie de otra.
 *
 * El orden importa: son los colores en el orden en que se asignan, elegidos para
 * distinguirse entre sí incluso en escala de grises al imprimir un reporte.
 *
 * @readonly
 * @type {Array.<string>}
 */
export const SERIE = [
  "var(--blue-600)",
  "var(--teal-600)",
  "var(--yellow-700)",
  "var(--violet-700)",
  "var(--cyan-600)",
  "var(--red-600)",
]

/**
 * Radios de borde, en píxeles: 4 en marcas pequeñas, 6 en botones y campos, 8 en
 * tarjetas y tablas, 12 en ventanas.
 *
 * Un número suelto en `sx={{ borderRadius: 2 }}` se multiplica por 3.
 *
 * @readonly
 * @enum {number}
 */
export const RADIO = {
  CHICO: 4,
  CONTROL: 6,
  NORMAL: 8,
  PILDORA: 8,
  GRANDE: 12,
}

/**
 * Las sombras que usa la app.
 *
 * Son pocas: las cosas se separan con bordes de 1 px. La sombra queda para lo que
 * de verdad flota: un menú, un aviso, una ventana.
 *
 * @readonly
 * @enum {string}
 */
export const SOMBRA = {
  NINGUNA: "none",
  TARJETA: "var(--sombra-1)",
  FLOTANTE: "var(--sombra-2)",
  MENU: "var(--sombra-2)",
  VENTANA: "var(--sombra-3)",
}

/**
 * Los valores de tipografía que se repiten.
 *
 * @readonly
 */
export const TIPO = {
  FAMILIA: '"IMA Publica", "Segoe UI", system-ui, sans-serif',
  ETIQUETA: { fontSize: "0.75rem", fontWeight: 600 },
  CABECERA_TABLA: { fontSize: "0.75rem", fontWeight: 600 },
}

/**
 * El borde estándar de un contenedor: 1 px del color de borde.
 *
 * @readonly
 * @type {string}
 */
export const BORDE = `1px solid ${COLOR.BORDE}`

/**
 * El relleno de una ventana, que cambia con el ancho.
 *
 * @readonly
 */
export const RELLENO_PANTALLA = { xs: 2, md: 4 }
