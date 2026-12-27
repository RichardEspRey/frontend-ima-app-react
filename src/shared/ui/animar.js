import { useLayoutEffect, useRef } from 'react';
import { CURVA_SUAVE } from './movimiento';

const SALIDA_MS = 140;
const PLEGAR_MS = 200;
const INDICADOR_MS = 240;
const REVELAR_MS = 220;
const PAUSA_MS = 480;
const NIVELES_REVELAR = 4;
const TOPE_REVELAR = 60;

/**
 * Si ahora no hay que mover nada: la persona pidió menos movimiento, la ventana
 * no está a la vista o el entorno no sabe animar (las pruebas).
 *
 * @returns {boolean} Si se salta la animación.
 */
export const sinAnimar = () =>
  typeof Element.prototype.animate !== 'function'
  || document.hidden
  || Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

/**
 * Anima un nodo con la curva de la app, si se puede.
 *
 * @param {(Element|null)} nodo Qué se mueve.
 * @param {Array.<object>} cuadros De dónde a dónde.
 * @param {number} duration Cuánto tarda, en milisegundos.
 * @param {object} [opciones] Lo demás que acepta `Element.animate`.
 * @returns {(object|null)} La animación, o nada si no hubo.
 */
export const animar = (nodo, cuadros, duration, opciones) =>
  nodo && !sinAnimar() ? nodo.animate(cuadros, { duration, easing: CURVA_SUAVE, ...opciones }) : null;

// Un iframe vuelve a cargar si se mueve de lugar: al despedirse se cambia por su hueco.
const vaciarMarcos = (nodo, medidas) => medidas.forEach(([marco, ancho, alto]) => {
  if (!nodo.contains(marco)) return;
  const hueco = document.createElement('div');
  hueco.className = marco.className;
  hueco.style.cssText = `width:${ancho}px;height:${alto}px`;
  marco.replaceWith(hueco);
});

/**
 * Deja que una ventana se vaya en lugar de desaparecer de golpe.
 * 
 * React ya quitó el nodo cuando esto corre, así que se vuelve a poner el mismo nodo,
 * sin nada que reaccione, el rato que dura la salida. Funciona igual con `open={false}`
 * que con `{abierta && <Dialog open />}`. La salida se dibuja en `hojas/piezas.css`.
 *
 * @param {object} ref La referencia al nodo raíz de la ventana.
 */
export const useDespedida = (ref) => {
  useLayoutEffect(() => {
    const nodo = ref.current;
    return () => {
      if (!nodo?.isConnected || sinAnimar()) return;
      const corridos = [...nodo.querySelectorAll('*')].filter((n) => n.scrollTop || n.scrollLeft).map((n) => [n, n.scrollTop, n.scrollLeft]);
      const marcos = [...nodo.querySelectorAll('iframe, object, embed')].map((n) => [n, n.offsetWidth, n.offsetHeight]);
      queueMicrotask(() => {
        if (nodo.isConnected) return;
        vaciarMarcos(nodo, marcos);
        nodo.removeAttribute('role');
        nodo.removeAttribute('aria-modal');
        nodo.setAttribute('aria-hidden', 'true');
        nodo.inert = true;
        nodo.classList.add('saliendo');
        document.body.appendChild(nodo);
        corridos.forEach(([n, arriba, izquierda]) => { n.scrollTop = arriba; n.scrollLeft = izquierda; });
        setTimeout(() => nodo.remove(), SALIDA_MS);
      });
    };
  }, [ref]);
};

/**
 * Desliza la marca de la pestaña elegida desde la anterior.
 *
 * @param {object} lista La referencia al contenedor de las pestañas.
 * @param {(string|number)} valor La pestaña elegida.
 * @param {object} [opciones] Cómo está dibujada la marca.
 * @param {string} [opciones.capa] El pseudoelemento que la dibuja.
 * @param {number} [opciones.margen] Lo que la marca deja libre a cada lado, en pixeles.
 */
export const useIndicador = (lista, valor, { capa = '::after', margen = 0 } = {}) => {
  const previa = useRef(null);
  useLayoutEffect(() => {
    const activa = lista.current?.querySelector('[role="tab"][aria-selected="true"]') ?? null;
    const antes = previa.current;
    previa.current = activa;
    if (!activa || !antes?.isConnected || antes === activa) return;
    const a = antes.getBoundingClientRect();
    const b = activa.getBoundingClientRect();
    const ancho = b.width - margen * 2;
    if (!a.width || ancho <= 0) return;
    animar(activa, [
      { transform: `translateX(${a.left - b.left}px) scaleX(${(a.width - margen * 2) / ancho})`, transformOrigin: 'left' },
      { transform: 'none', transformOrigin: 'left' },
    ], INDICADOR_MS, { pseudoElement: capa });
  }, [lista, valor, capa, margen]);
};

/**
 * Funde los datos cuando reemplazan a su esqueleto.
 * 
 * Se pone en el esqueleto: al irse, busca qué llegó en su lugar y lo aclara.
 *
 * @param {object} ref La referencia al esqueleto.
 */
export const useRevelar = (ref) => {
  useLayoutEffect(() => {
    const nodo = ref.current;
    return () => {
      if (!nodo?.isConnected || sinAnimar()) return;
      const niveles = [];
      for (let p = nodo.parentElement; p && niveles.length < NIVELES_REVELAR; p = p.parentElement) niveles.push([p, new Set(p.children)]);
      queueMicrotask(() => {
        if (nodo.isConnected) return;
        const nivel = niveles.find(([p]) => p.isConnected);
        if (!nivel) return;
        [...nivel[0].children]
          .filter((hijo) => !nivel[1].has(hijo))
          .slice(0, TOPE_REVELAR)
          .forEach((hijo) => animar(hijo, [{ opacity: 0 }, { opacity: 1 }], REVELAR_MS));
      });
    };
  }, [ref]);
};

// El espacio que el contenedor deja entre renglones: también tiene que cerrarse.
const hueco = (nodo) => {
  const padre = getComputedStyle(nodo.parentElement);
  return /flex|grid/.test(padre.display) ? parseFloat(padre.rowGap) || 0 : 0;
};

const plegado = (nodo) => ({ height: '0px', marginBottom: `${-hueco(nodo)}px`, opacity: 0, overflow: 'hidden' });
const extendido = (nodo) => ({ height: `${nodo.offsetHeight}px`, marginBottom: '0px', opacity: 1, overflow: 'hidden' });

/**
 * Abre un renglón que se agrega y pliega el que se quita.
 * 
 * Solo cuando la lista cambia de uno en uno: al cargar o reemplazar todo no se mueve nada.
 *
 * @param {object} ref La referencia al renglón.
 * @param {object} cuenta La referencia con cuántos renglones había.
 * @param {number} total Cuántos hay ahora.
 */
export const useRenglonVivo = (ref, cuenta, total) => {
  const alMontar = useRef(total);
  useLayoutEffect(() => {
    const nodo = ref.current;
    const contar = () => cuenta.current;
    if (contar() !== null && alMontar.current - contar() === 1) animar(nodo, [plegado(nodo), extendido(nodo)], PLEGAR_MS);
    return () => {
      if (!nodo?.isConnected || sinAnimar()) return;
      const antes = contar();
      const padre = nodo.parentNode;
      const siguiente = nodo.nextSibling;
      const cuadros = [extendido(nodo), plegado(nodo)];
      queueMicrotask(() => {
        if (nodo.isConnected || !padre.isConnected || antes - contar() !== 1) return;
        if (siguiente && siguiente.parentNode !== padre) return;
        nodo.inert = true;
        nodo.setAttribute('aria-hidden', 'true');
        padre.insertBefore(nodo, siguiente);
        animar(nodo, cuadros, PLEGAR_MS, { fill: 'forwards' });
        setTimeout(() => nodo.remove(), PLEGAR_MS);
      });
    };
  }, [ref, cuenta]);
};

/**
 * Sacude un campo que falta corregir.
 *
 * @param {Element} nodo El campo.
 * @returns {(object|null)} La animación.
 */
export const sacudir = (nodo) => animar(nodo, [0, -6, 5, -4, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })), 320, { easing: 'ease-out' });

const enCurso = new Set();

/**
 * Apunta un botón que está cargando, para que `palomear` lo encuentre.
 *
 * @param {Function} marcar Pone la palomita en el botón.
 * @returns {Function} Lo que lo da de baja.
 */
export const seguirCarga = (marcar) => {
  enCurso.add(marcar);
  return () => { enCurso.delete(marcar); };
};

/**
 * Pone la palomita en los botones que están cargando y espera a que se vea.
 * 
 * Se llama cuando el servidor ya confirmó y antes de cerrar la ventana. Donde el éxito
 * ya sale en un aviso con su propia palomita no hace falta.
 *
 * @returns {Promise} Se cumple cuando ya se puede cerrar.
 */
export const palomear = () => {
  if (enCurso.size === 0 || sinAnimar()) return Promise.resolve();
  enCurso.forEach((marcar) => marcar());
  return new Promise((seguir) => { setTimeout(seguir, PAUSA_MS); });
};
