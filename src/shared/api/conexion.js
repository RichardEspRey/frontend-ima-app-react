import { ApiError, CAUSA_ERROR, esCancelacion } from './errors';
import { guardarCopia, leerCopia, llaveDeCopia } from './copias';

/**
 * Cuántos fallos seguidos hacen falta para decir que no hay conexión.
 *
 * Con uno solo bastaría un PHP roto —que el navegador reporta igual que una red
 * caída— para anunciar una desconexión que no existe.
 *
 * @readonly
 * @type {number}
 */
export const FALLOS_PARA_AVISAR = 2;
const ESPERA_MS = 12000;
const ESPERA_CAIDA_MS = 3000;

let fallosSeguidos = 0;
let estado = { caida: false, copiaDesde: null, volvio: false };
const oyentes = new Set();

const cambiarEstado = (nuevo) => {
  const siguiente = { ...estado, ...nuevo };
  if (Object.keys(siguiente).every((clave) => siguiente[clave] === estado[clave])) return;
  estado = siguiente;
  oyentes.forEach((avisar) => avisar());
};

const anotarFallo = () => {
  fallosSeguidos += 1;
  cambiarEstado({ caida: fallosSeguidos >= FALLOS_PARA_AVISAR });
};

const anotarExito = () => {
  fallosSeguidos = 0;
  cambiarEstado({ caida: false, volvio: estado.copiaDesde !== null });
};

const anotarCopia = (fecha) => {
  cambiarEstado({ copiaDesde: Math.min(fecha, estado.copiaDesde ?? fecha), volvio: false });
};

/**
 * El estado de la conexión, para `useSyncExternalStore`.
 *
 * @returns {{caida: boolean, copiaDesde: (number|null), volvio: boolean}} Si no hay conexión; de
 *   cuándo es la copia más vieja en pantalla; y si la conexión volvió con copias a la vista.
 */
export const estadoConexion = () => estado;

/**
 * Indica si las últimas peticiones a la API no llegaron al servidor.
 *
 * @returns {boolean} `true` si se considera que no hay conexión.
 */
export const sinConexion = () => estado.caida;

/**
 * Se llama al cambiar de pantalla: lo que se veía ya no está.
 *
 * @returns {void}
 */
export const olvidarCopiasVistas = () => cambiarEstado({ copiaDesde: null, volvio: false });

/**
 * Avisa cada vez que cambia {@link estadoConexion}.
 *
 * @param {Function} avisar Qué llamar cuando cambia.
 * @returns {Function} Función para dejar de escuchar.
 */
export const escucharConexion = (avisar) => {
  oyentes.add(avisar);
  return () => oyentes.delete(avisar);
};

const archivoDe = (url) => String(url).split("?")[0].split("/").pop()

const conJsonSeguro = (respuesta, endpoint) => {
  const leerTexto = respuesta.text.bind(respuesta)
  respuesta.json = async () => {
    const texto = await leerTexto()
    try {
      return JSON.parse(texto)
    } catch {
      throw new ApiError({
        mensaje: respuesta.ok
          ? "La respuesta del servidor no es válida. Si estabas guardando, revisa si se guardó antes de repetirlo."
          : "El servidor tuvo un problema. Intenta de nuevo más tarde.",
        causa: respuesta.ok ? CAUSA_ERROR.RESPUESTA_INVALIDA : CAUSA_ERROR.HTTP,
        endpoint,
        op: "",
        detalle: `${respuesta.status} ${texto.slice(0, 300)}`,
      })
    }
  }
  return respuesta
}

const copiarAlLeer = (respuesta, llave, guardar) => {
  if (!respuesta.ok) return;
  const leerTexto = respuesta.text.bind(respuesta);
  respuesta.text = async () => {
    const texto = await leerTexto();
    guardar(llave, texto);
    return texto;
  };
};

const respuestaOCopia = (peticion, buscarCopia, esperaMs) =>
  new Promise((resolver, rechazar) => {
    const reloj = setTimeout(async () => {
      const copia = await buscarCopia();
      if (copia) resolver({ copia });
    }, esperaMs);
    peticion.then(
      (respuesta) => { clearTimeout(reloj); resolver({ respuesta }); },
      (error) => { clearTimeout(reloj); rechazar(error); }
    );
  });

/**
 * Envuelve `fetch` para que los fallos lleguen como `ApiError` y las consultas sirvan sin red.
 *
 * Lo que se lee con conexión se guarda en `copias.js`. Cuando no hay red —o tarda más de 12
 * segundos, 3 si ya se sabe que está caída— se contesta con la copia. Quien necesite lo que
 * hay de verdad en el servidor pasa `sinCopia: true` en las opciones. Lo que va a otros
 * sitios y las cancelaciones pasan intactos.
 *
 * @param {Function} original El `fetch` a envolver.
 * @param {string} apiHost La dirección base de la API.
 * @param {object} [ajustes] De dónde salen las copias.
 * @param {Function} [ajustes.obtenerUsuario] Da el id de quien tiene la sesión.
 * @param {Function} [ajustes.guardar] Guarda una copia.
 * @param {Function} [ajustes.leer] Busca una copia.
 * @returns {Function} Un `fetch` equivalente.
 */
export const vigilarFetch = (original, apiHost, { obtenerUsuario = () => null, guardar = guardarCopia, leer = leerCopia } = {}) => async (url, opciones) => {
  if (!apiHost || !String(url ?? '').startsWith(apiHost)) return original(url, opciones);

  const llave = llaveDeCopia(url, opciones?.body, obtenerUsuario());
  const buscarCopia = async () => (llave && !opciones?.sinCopia ? leer(llave) : null);
  const contestarCopia = (copia) => {
    anotarCopia(copia.fecha);
    return conJsonSeguro(new Response(copia.texto, { status: 200, headers: { 'Content-Type': 'application/json' } }), archivoDe(url));
  };

  let resultado;
  try {
    resultado = await respuestaOCopia(original(url, opciones), buscarCopia, sinConexion() ? ESPERA_CAIDA_MS : ESPERA_MS);
  } catch (error) {
    if (esCancelacion(error)) throw error;
    anotarFallo();
    const copia = await buscarCopia();
    if (copia) return contestarCopia(copia);
    throw new ApiError({
      mensaje: 'No se pudo conectar con el servidor. Revisa tu conexión.',
      causa: CAUSA_ERROR.RED,
      endpoint: archivoDe(url),
      op: '',
      detalle: error,
    });
  }

  if (resultado.copia) {
    anotarFallo();
    return contestarCopia(resultado.copia);
  }
  anotarExito();
  if (llave) copiarAlLeer(resultado.respuesta, llave, guardar);
  return conJsonSeguro(resultado.respuesta, archivoDe(url));
};

/**
 * Instala {@link vigilarFetch} sobre `window.fetch`, una sola vez, al arrancar.
 *
 * @param {string} apiHost La dirección base de la API.
 * @param {object} [opciones] Los ajustes de {@link vigilarFetch}.
 * @returns {void}
 */
export const instalarVigilancia = (apiHost, opciones) => {
  if (window.fetch.__vigilado) return;
  const vigilado = vigilarFetch(window.fetch.bind(window), apiHost, opciones);
  vigilado.__vigilado = true;
  window.fetch = vigilado;
};
