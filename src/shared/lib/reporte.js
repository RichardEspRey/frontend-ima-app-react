import { version } from "../../../package.json"

/**
 * Arma el texto que la persona copia para reportar un fallo de pantalla.
 *
 * @param {object} datos Lo que se sabe del fallo.
 * @param {*} datos.error El error capturado.
 * @param {string} [datos.componentes] Traza de componentes de React.
 * @param {(string|number)} [datos.usuario] Id de quien tiene la sesión.
 * @param {string} [datos.pantalla] Ruta donde pasó.
 * @param {Date} [datos.fecha] Cuándo pasó.
 * @returns {string} El reporte en texto plano.
 */
export function crearReporte({ error, componentes, usuario, pantalla, fecha = new Date() }) {
  return [
    `IMA Desktop ${version}`,
    `Fecha: ${fecha.toLocaleString("es-MX")}`,
    `Pantalla: ${pantalla || "/"}`,
    `Usuario: ${usuario ?? "sin sesión"}`,
    "",
    error?.stack || String(error),
    componentes ? `\nComponentes:${componentes}` : "",
  ]
    .join("\n")
    .trim()
}
