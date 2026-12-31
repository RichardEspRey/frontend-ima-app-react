import { CAUSA, ErrorServidor, esCancelacion } from './errores';
import { guardarCopia, leerCopia, llaveDeCopia } from './copias';
import { marcarListasViejas, puedeCambiarDatos } from './listasGuardadas';

const FALLOS_PARA_AVISAR = 2;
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

export const estadoConexion = () => estado;

export const sinConexion = () => estado.caida;

export const olvidarCopiasVistas = () => cambiarEstado({ copiaDesde: null, volvio: false });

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

export const vigilarFetch = (original, apiHost, { obtenerUsuario = () => null, guardar = guardarCopia, leer = leerCopia } = {}) => async (url, opciones) => {
  if (!apiHost || !String(url ?? '').startsWith(apiHost)) return original(url, opciones);

  const llave = llaveDeCopia(url, opciones?.body, obtenerUsuario());
  const buscarCopia = async () => (llave && !opciones?.sinCopia ? leer(llave) : null);
  const contestarCopia = (copia) => {
    marcarListasViejas();
    anotarCopia(copia.fecha);
    return conJsonSeguro(new Response(copia.texto, { status: 200, headers: { 'Content-Type': 'application/json' } }));
  };

  const cambiaDatos = puedeCambiarDatos(url, opciones?.body);
  let resultado;
  try {
    const peticion = original(url, opciones);
    resultado = await respuestaOCopia(cambiaDatos ? peticion.finally(marcarListasViejas) : peticion, buscarCopia, sinConexion() ? ESPERA_CAIDA_MS : ESPERA_MS);
  } catch (error) {
    if (esCancelacion(error)) throw error;
    anotarFallo();
    const copia = await buscarCopia();
    if (copia) return contestarCopia(copia);
    throw new ErrorServidor(CAUSA.CONEXION, error);
  }

  if (resultado.copia) {
    anotarFallo();
    return contestarCopia(resultado.copia);
  }
  anotarExito();
  if (llave) copiarAlLeer(resultado.respuesta, llave, guardar);
  return conJsonSeguro(resultado.respuesta);
};

export const instalarVigilancia = (apiHost, opciones) => {
  if (window.fetch.__vigilado) return;
  const vigilado = vigilarFetch(window.fetch.bind(window), apiHost, opciones);
  vigilado.__vigilado = true;
  window.fetch = vigilado;
};
