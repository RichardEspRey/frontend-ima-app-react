export const CAUSA = {
  CONEXION: 'conexion',
  SERVIDOR: 'servidor',
  RESPUESTA: 'respuesta',
};

const MENSAJES = {
  [CAUSA.CONEXION]: 'No se pudo conectar con el servidor. Revisa tu conexión.',
  [CAUSA.SERVIDOR]: 'El servidor tuvo un problema. Intenta de nuevo más tarde.',
  [CAUSA.RESPUESTA]: 'La respuesta del servidor no es válida. Si estabas guardando, revisa si se guardó antes de repetirlo.',
};

const MENSAJE_GENERAL = 'Ocurrió un error inesperado.';
const ERRORES_DE_CODIGO = new Set(['TypeError', 'ReferenceError', 'SyntaxError', 'RangeError']);

export class ErrorServidor extends Error {
  constructor(causa, detalle) {
    super(MENSAJES[causa]);
    this.name = 'ErrorServidor';
    this.causa = causa;
    this.detalle = detalle;
  }
}

export const esCancelacion = (error) => error?.name === 'AbortError';

const esFalloDeRed = (error) =>
  error?.name === 'TypeError' && /fetch|network|load failed/i.test(error.message ?? '');

export const esFaltaDeConexion = (error) => error?.causa === CAUSA.CONEXION || error?.name === 'TimeoutError' || esFalloDeRed(error);

const esDeCodigo = (error) => ERRORES_DE_CODIGO.has(error?.name);

export const mensajeDeError = (error, general = MENSAJE_GENERAL) => {
  if (typeof error === 'string') return error || general;
  if (esFalloDeRed(error)) return MENSAJES[CAUSA.CONEXION];
  if (!error?.message || esDeCodigo(error) || esCancelacion(error)) return general;
  return error.message;
};

export const seDebeAvisar = (error) =>
  Boolean(error) && !esCancelacion(error) && error.name !== 'NotAllowedError';

export const crearReporte = ({ error, componentes, version, pantalla, usuario, fecha = new Date() }) =>
  [
    `IMA Desktop ${version}`,
    `Fecha: ${fecha.toLocaleString('es-MX')}`,
    `Pantalla: ${pantalla || '/'}`,
    `Usuario: ${usuario ?? 'sin sesión'}`,
    '',
    error?.stack || String(error),
    componentes ? `\nComponentes:${componentes}` : '',
  ]
    .join('\n')
    .trim();
