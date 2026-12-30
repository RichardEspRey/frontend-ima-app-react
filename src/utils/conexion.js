import { CAUSA, ErrorServidor, esCancelacion } from './errores';

const FALLOS_PARA_AVISAR = 2;

let fallosSeguidos = 0;
const oyentes = new Set();

const cambiarFallos = (nuevos) => {
  const antes = sinConexion();
  fallosSeguidos = nuevos;
  if (sinConexion() !== antes) oyentes.forEach((avisar) => avisar());
};

export const sinConexion = () => fallosSeguidos >= FALLOS_PARA_AVISAR;

export const escucharConexion = (avisar) => {
  oyentes.add(avisar);
  return () => oyentes.delete(avisar);
};

export const conJsonSeguro = (respuesta) => {
  const leerTexto = respuesta.text.bind(respuesta);
  respuesta.json = async () => {
    const texto = await leerTexto();
    try {
      return JSON.parse(texto);
    } catch {
      throw new ErrorServidor(respuesta.ok ? CAUSA.RESPUESTA : CAUSA.SERVIDOR, `${respuesta.status} ${texto.slice(0, 300)}`);
    }
  };
  return respuesta;
};

export const vigilarFetch = (original, apiHost) => async (url, opciones) => {
  if (!apiHost || !String(url ?? '').startsWith(apiHost)) return original(url, opciones);

  let respuesta;
  try {
    respuesta = await original(url, opciones);
  } catch (error) {
    if (esCancelacion(error)) throw error;
    cambiarFallos(fallosSeguidos + 1);
    throw new ErrorServidor(CAUSA.CONEXION, error);
  }
  cambiarFallos(0);
  return conJsonSeguro(respuesta);
};

export const instalarVigilancia = (apiHost) => {
  if (window.fetch.__vigilado) return;
  const vigilado = vigilarFetch(window.fetch.bind(window), apiHost);
  vigilado.__vigilado = true;
  window.fetch = vigilado;
};
