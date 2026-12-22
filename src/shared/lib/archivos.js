const EXTENSIONES_IMAGEN = /\.(jpe?g|png|gif|webp|bmp)(\?|$)/i;

/**
 * Si un archivo se ve como imagen y no como PDF.
 *
 * Decide por la extensión y no por el tipo MIME, porque para lo que ya está en
 * el servidor solo se tiene el nombre.
 *
 * @param {string} nombreOUrl Nombre del archivo o su URL.
 * @returns {boolean} `true` si hay que pintarlo como imagen.
 */
export const esImagen = (nombreOUrl) => EXTENSIONES_IMAGEN.test(String(nombreOUrl || ""));
