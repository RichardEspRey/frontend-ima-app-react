const ANCHOS = { xs: 0, sm: 600, md: 900, lg: 1200, xl: 1536 };
const ESPACIO = 8;
const RADIO = 3;

const COLORES = {
  primary: 'var(--marca-texto)', 'primary.main': 'var(--marca-texto)', 'primary.dark': 'var(--accion-hover)', 'primary.light': 'var(--accion-suave)', 'primary.contrastText': 'var(--marca-texto)',
  secondary: 'var(--fg-muted)', 'secondary.main': 'var(--fg-muted)',
  success: 'var(--green-700)', 'success.main': 'var(--green-700)', 'success.dark': 'var(--green-800)', 'success.light': 'var(--green-500)',
  warning: 'var(--amber-700)', 'warning.main': 'var(--amber-700)', 'warning.dark': 'var(--amber-700)', 'warning.light': 'var(--amber-500)',
  error: 'var(--red-700)', 'error.main': 'var(--red-700)', 'error.dark': 'var(--red-800)', 'error.light': 'var(--red-500)',
  info: 'var(--blue-700)', 'info.main': 'var(--blue-700)', 'info.light': 'var(--blue-500)', 'info.dark': 'var(--blue-700)',
  'text.primary': 'var(--fg)', textPrimary: 'var(--fg)', 'text.secondary': 'var(--fg-muted)', textSecondary: 'var(--fg-muted)', 'text.disabled': 'var(--fg-faint)',
  'background.paper': 'var(--surface)', 'background.default': 'var(--bg)', divider: 'var(--line)',
  action: 'var(--fg-subtle)', 'action.active': 'var(--fg-subtle)', 'action.hover': 'var(--surface-2)', 'action.selected': 'var(--accion-suave)', 'action.disabled': 'var(--fg-faint)', 'action.disabledBackground': 'var(--surface-4)',
  disabled: 'var(--fg-faint)', 'common.white': '#fff', 'common.black': '#000',
  'grey.50': 'var(--surface-2)', 'grey.100': 'var(--surface-3)', 'grey.200': 'var(--surface-4)', 'grey.300': 'var(--line-strong)', 'grey.400': 'var(--fg-faint)', 'grey.500': 'var(--fg-subtle)', 'grey.600': 'var(--fg-muted)', 'grey.700': 'var(--fg-2)', 'grey.800': 'var(--fg-2)', 'grey.900': 'var(--fg)',
};

/**
 * Traduce el nombre de un color de la paleta a su variable de CSS.
 *
 * @param {*} valor Valor a traducir.
 * @returns {*} El valor listo para CSS.
 */
export const color = (valor) => (typeof valor === 'string' ? COLORES[valor] ?? valor : valor);

const TEMA = {
  palette: { grey: { 50: 'var(--surface-2)', 100: 'var(--surface-3)', 200: 'var(--surface-4)', 300: 'var(--line-strong)' } },
  spacing: (n) => `${n * ESPACIO}px`,
};

const espacio = (v) => (typeof v === 'number' ? `${v * ESPACIO}px` : v);
const medida = (v) => {
  if (typeof v !== 'number') return v;
  return v > 0 && v <= 1 ? `${v * 100}%` : `${v}px`;
};
const pixeles = (v) => (typeof v === 'number' ? `${v}px` : v);
const radio = (v) => (typeof v === 'number' ? `${v * RADIO}px` : v);
const borde = (v) => (typeof v === 'number' ? `${v}px solid` : v);
const SOMBRAS = ['none', 'var(--sombra-1)', 'var(--sombra-1)', 'var(--sombra-2)'];
const sombra = (v) => (typeof v === 'number' ? SOMBRAS[v] ?? 'var(--sombra-3)' : v);

const REGLAS = {
  m: [['margin'], espacio], mt: [['margin-top'], espacio], mr: [['margin-right'], espacio], mb: [['margin-bottom'], espacio], ml: [['margin-left'], espacio],
  mx: [['margin-left', 'margin-right'], espacio], my: [['margin-top', 'margin-bottom'], espacio],
  p: [['padding'], espacio], pt: [['padding-top'], espacio], pr: [['padding-right'], espacio], pb: [['padding-bottom'], espacio], pl: [['padding-left'], espacio],
  px: [['padding-left', 'padding-right'], espacio], py: [['padding-top', 'padding-bottom'], espacio],
  bgcolor: [['background-color'], color],
};
['margin', 'marginTop', 'marginRight', 'marginBottom', 'marginLeft', 'padding', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'gap', 'rowGap', 'columnGap'].forEach((k) => { REGLAS[k] = [null, espacio]; });
['width', 'height', 'minWidth', 'minHeight', 'maxWidth', 'maxHeight'].forEach((k) => { REGLAS[k] = [null, medida]; });
['color', 'backgroundColor', 'borderColor', 'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor', 'fill', 'stroke'].forEach((k) => { REGLAS[k] = [null, color]; });
['border', 'borderTop', 'borderRight', 'borderBottom', 'borderLeft'].forEach((k) => { REGLAS[k] = [null, borde]; });
['borderRadius'].forEach((k) => { REGLAS[k] = [null, radio]; });
REGLAS.boxShadow = [null, sombra];

const SIN_UNIDAD = new Set(['fontWeight', 'lineHeight', 'opacity', 'zIndex', 'flex', 'flexGrow', 'flexShrink', 'order', 'zoom', 'aspectRatio', 'gridColumn', 'gridRow', 'WebkitLineClamp', 'strokeOpacity', 'fillOpacity', 'animationIterationCount', 'columnCount']);

const PROPS_SISTEMA = new Set([
  'm', 'mt', 'mr', 'mb', 'ml', 'mx', 'my', 'p', 'pt', 'pr', 'pb', 'pl', 'px', 'py', 'bgcolor', 'color', 'display', 'alignItems', 'justifyContent', 'flexDirection', 'flexWrap', 'flex', 'flexGrow', 'flexShrink', 'gap', 'rowGap', 'columnGap',
  'width', 'height', 'minWidth', 'minHeight', 'maxWidth', 'maxHeight', 'border', 'borderTop', 'borderRight', 'borderBottom', 'borderLeft', 'borderColor', 'borderRadius', 'boxShadow', 'position', 'top', 'right', 'bottom', 'left', 'zIndex', 'overflow',
  'fontWeight', 'fontSize', 'fontStyle', 'fontFamily', 'lineHeight', 'letterSpacing', 'textAlign', 'textTransform', 'whiteSpace', 'opacity', 'alignSelf',
]);

/**
 * Separa las propiedades de estilo de las demás.
 *
 * @param {object} props Propiedades de la pieza.
 * @returns {Array.<object>} Los estilos y el resto.
 */
export const separarSistema = (props) => {
  const sistema = {};
  const resto = {};
  Object.entries(props).forEach(([k, v]) => {
    if (PROPS_SISTEMA.has(k)) sistema[k] = v;
    else resto[k] = v;
  });
  return [sistema, resto];
};

const aGuion = (k) => (k.startsWith('--') ? k : k.replace(/^Webkit/, '-webkit').replace(/^Moz/, '-moz').replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`));

const declarar = (clave, valor) => {
  if (valor === null || valor === undefined || valor === false || valor === true || valor === '') return '';
  const regla = REGLAS[clave];
  const nombres = regla?.[0] ?? [aGuion(clave)];
  let final = regla ? regla[1](valor) : valor;
  if (typeof final === 'number' && !SIN_UNIDAD.has(clave) && !clave.startsWith('--')) final = pixeles(final);
  return nombres.map((n) => `${n}:${final};`).join('');
};

const esObjeto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const esPorAncho = (v) => esObjeto(v) && Object.keys(v).length > 0 && Object.keys(v).every((k) => k in ANCHOS);

const repartirSelector = (texto) => {
  const partes = [];
  let nivel = 0;
  let actual = '';
  for (const c of texto) {
    if (c === '(') nivel += 1;
    if (c === ')') nivel -= 1;
    if (c === ',' && nivel === 0) {
      partes.push(actual.trim());
      actual = '';
    } else actual += c;
  }
  partes.push(actual.trim());
  return partes;
};

const anidar = (padre, hijo) =>
  repartirSelector(hijo).flatMap((h) => repartirSelector(padre).map((p) => (h.includes('&') ? h.replaceAll('&', p) : `${p} ${h}`))).join(',');

const escribir = (estilos, selector, salida) => {
  let base = '';
  const porAncho = {};
  const anidados = [];
  Object.entries(estilos).forEach(([clave, valorCrudo]) => {
    const valor = typeof valorCrudo === 'function' ? valorCrudo(TEMA) : valorCrudo;
    if (clave in ANCHOS && esObjeto(valor)) {
      anidados.push([`@media (min-width:${ANCHOS[clave]}px)`, valor]);
    } else if (esPorAncho(valor)) {
      Object.entries(valor).forEach(([ancho, v]) => { porAncho[ancho] = (porAncho[ancho] || '') + declarar(clave, v); });
    } else if (esObjeto(valor)) {
      anidados.push([clave, valor]);
    } else if (Array.isArray(valor)) {
      Object.keys(ANCHOS).forEach((ancho, i) => { if (i < valor.length) porAncho[ancho] = (porAncho[ancho] || '') + declarar(clave, valor[i]); });
    } else {
      base += declarar(clave, valor);
    }
  });
  if (base) salida.push(`${selector}{${base}}`);
  Object.keys(ANCHOS).forEach((ancho) => {
    if (!porAncho[ancho]) return;
    salida.push(ANCHOS[ancho] === 0 ? `${selector}{${porAncho[ancho]}}` : `@media (min-width:${ANCHOS[ancho]}px){${selector}{${porAncho[ancho]}}}`);
  });
  anidados.forEach(([clave, valor]) => {
    if (clave.startsWith('@keyframes')) {
      const pasos = Object.entries(valor).map(([paso, e]) => `${paso}{${Object.entries(e).map(([k, v]) => declarar(k, v)).join('')}}`).join('');
      salida.push(`${clave}{${pasos}}`);
    } else if (clave.startsWith('@')) {
      const dentro = [];
      escribir(valor, selector, dentro);
      dentro.forEach((r) => salida.push(`${clave}{${r}}`));
    } else {
      escribir(valor, anidar(selector, clave), salida);
    }
  });
};

/**
 * Une un sx escrito como objeto, arreglo o función en un solo objeto.
 *
 * @param {(object|Array|Function)} sx Estilos.
 * @returns {object} El objeto de estilos.
 */
export const aplanar = (sx) => {
  if (!sx) return {};
  if (Array.isArray(sx)) return Object.assign({}, ...sx.map(aplanar));
  if (typeof sx === 'function') return aplanar(sx(TEMA));
  return sx;
};

const resumen = (texto) => {
  let a = 5381;
  let b = 52711;
  for (let i = 0; i < texto.length; i += 1) {
    const c = texto.charCodeAt(i);
    a = (a * 33) ^ c;
    b = (b * 31) ^ c;
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
};

const PRUEBA = '.\u0001';
const conocidas = new Map();
let hoja = null;

const obtenerHoja = () => {
  if (hoja?.ownerNode?.isConnected) return hoja;
  const etiqueta = document.createElement('style');
  etiqueta.setAttribute('data-ima-estilos', '');
  document.body.appendChild(etiqueta);
  hoja = etiqueta.sheet;
  return hoja;
};

/**
 * Convierte un sx en reglas de CSS.
 *
 * @param {(object|Array|Function)} sx Estilos.
 * @param {string} selector Selector de CSS.
 * @returns {Array.<string>} Las reglas.
 */
export const reglasDe = (sx, selector) => {
  const salida = [];
  escribir(aplanar(sx), selector, salida);
  return salida;
};

/**
 * Da la clase que corresponde a un sx e inserta sus reglas la primera vez.
 *
 * @param {(object|Array|Function)} sx Estilos.
 * @returns {string} La clase, o vacío.
 */
export const claseSx = (sx) => {
  if (!sx) return '';
  const reglas = reglasDe(sx, PRUEBA + PRUEBA);
  if (reglas.length === 0) return '';
  const texto = reglas.join('');
  const guardada = conocidas.get(texto);
  if (guardada) return guardada;
  const clase = `sx-${resumen(texto)}`;
  if (typeof document !== 'undefined') {
    const destino = obtenerHoja();
    reglas.forEach((regla) => {
      try {
        destino.insertRule(regla.replaceAll(PRUEBA, `.${clase}`), destino.cssRules.length);
      } catch (error) {
        if (import.meta.env?.DEV) console.warn('Estilo no aplicado:', regla, error.message);
      }
    });
  }
  conocidas.set(texto, clase);
  return clase;
};
