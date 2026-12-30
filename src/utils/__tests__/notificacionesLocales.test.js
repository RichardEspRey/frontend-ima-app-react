import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import {
  EVENTO_NOTIFICACIONES_LOCALES,
  aplicarCambios,
  leerEstado,
  leerPendientes,
  llaveLeidas,
  llaveOcultas,
  mismoEstado,
  registrarCambios,
  restaurarOcultas,
  sincronizarEstado,
} from '../notificacionesLocales';

const crearNavegador = () => {
  const datos = new Map();
  return {
    getItem: (k) => (datos.has(k) ? datos.get(k) : null),
    setItem: (k, v) => datos.set(k, String(v)),
  };
};

const crearServidor = () => {
  const filas = new Map();
  const servidor = {
    caido: false,
    envios: [],
    enviar: async (_id, cambios) => {
      if (servidor.caido) throw new Error('sin conexión');
      servidor.envios.push(cambios.length);
      cambios.forEach(({ id, leido, oculto }) => {
        const fila = filas.get(id) || { leido: 0, oculto: 0 };
        filas.set(id, { leido: Math.max(fila.leido, leido || 0), oculto: oculto ?? fila.oculto });
      });
    },
    obtener: async () => {
      if (servidor.caido) throw new Error('sin conexión');
      const con = (campo) => [...filas].filter(([, f]) => f[campo]).map(([id]) => id);
      return { leidos: con('leido'), ocultos: con('oculto') };
    },
  };
  return servidor;
};

const usar = (navegador) => vi.stubGlobal('localStorage', navegador);
const leidas = () => [...leerEstado(7).leidas].sort();
const ocultas = () => [...leerEstado(7).ocultas].sort();

describe('lo leído de la campana entre navegadores', () => {
  let chrome;
  let safari;
  let servidor;

  beforeEach(() => {
    chrome = crearNavegador();
    safari = crearNavegador();
    servidor = crearServidor();
    vi.stubGlobal('window', new EventTarget());
  });
  afterEach(() => vi.unstubAllGlobals());

  it('lo que se marca en uno se ve en el otro', async () => {
    usar(chrome);
    registrarCambios(7, [12, 'sin-diesel-8'], { leido: 1 });
    registrarCambios(7, ['comentario-3'], { oculto: 1 });
    expect(leidas()).toEqual(['12', 'sin-diesel-8']);
    expect(await sincronizarEstado(7, servidor)).toBe(true);
    expect(leerPendientes(7)).toEqual({});

    usar(safari);
    expect(leidas()).toEqual([]);
    await sincronizarEstado(7, servidor);
    expect(leidas()).toEqual(['12', 'sin-diesel-8']);
    expect(ocultas()).toEqual(['comentario-3']);
  });

  it('la primera vez junta lo que cada navegador ya tenía', async () => {
    chrome.setItem(llaveLeidas(7), JSON.stringify([1, 'a']));
    safari.setItem(llaveLeidas(7), JSON.stringify(['b']));
    safari.setItem(llaveOcultas(7), JSON.stringify(['b', 'c']));
    usar(chrome);
    await sincronizarEstado(7, servidor);
    usar(safari);
    await sincronizarEstado(7, servidor);
    expect(leidas()).toEqual(['1', 'a', 'b']);
    usar(chrome);
    await sincronizarEstado(7, servidor);
    expect(leidas()).toEqual(['1', 'a', 'b']);
    expect(ocultas()).toEqual(['b', 'c']);
  });

  it('sin conexión se queda en el navegador y se envía después', async () => {
    usar(chrome);
    servidor.caido = true;
    registrarCambios(7, ['a'], { leido: 1 });
    expect(await sincronizarEstado(7, servidor)).toBe(false);
    expect(leidas()).toEqual(['a']);
    servidor.caido = false;
    await sincronizarEstado(7, servidor);
    expect((await servidor.obtener()).leidos).toEqual(['a']);
  });

  it('deshacer regresa el aviso en los dos', async () => {
    usar(chrome);
    registrarCambios(7, ['a', 'b'], { oculto: 1 });
    await sincronizarEstado(7, servidor);
    usar(safari);
    await sincronizarEstado(7, servidor);
    registrarCambios(7, ['a'], { oculto: 0 });
    await sincronizarEstado(7, servidor);
    usar(chrome);
    await sincronizarEstado(7, servidor);
    expect(ocultas()).toEqual(['b']);
  });

  it('no pierde lo que se marca mientras se está enviando', async () => {
    usar(chrome);
    registrarCambios(7, ['a'], { leido: 1 });
    const obtener = async () => {
      const antes = await servidor.obtener();
      registrarCambios(7, ['b'], { leido: 1 });
      return antes;
    };
    await sincronizarEstado(7, { enviar: servidor.enviar, obtener });
    expect(leidas()).toEqual(['a', 'b']);
    expect(leerPendientes(7)).toEqual({ b: { leido: 1 } });
  });

  it('manda en partes cuando son muchos', async () => {
    usar(chrome);
    registrarCambios(7, Array.from({ length: 450 }, (_, i) => `x-${i}`), { leido: 1 });
    await sincronizarEstado(7, servidor);
    expect(servidor.envios).toEqual([200, 200, 50]);
  });

  it('cada persona tiene lo suyo en la misma computadora', async () => {
    usar(chrome);
    registrarCambios(7, ['a'], { leido: 1 });
    expect(leerEstado(8).leidas.size).toBe(0);
  });

  it('un identificador demasiado largo se queda solo en ese navegador', async () => {
    usar(chrome);
    const largo = 'x'.repeat(191);
    registrarCambios(7, [largo], { leido: 1 });
    await sincronizarEstado(7, servidor);
    expect(servidor.envios).toEqual([]);
    expect(leidas()).toEqual([largo]);
  });

  it('restaurar devuelve todos y avisa a la campana', () => {
    usar(chrome);
    registrarCambios(7, ['a', 'b'], { oculto: 1 });
    const escucha = vi.fn();
    window.addEventListener(EVENTO_NOTIFICACIONES_LOCALES, escucha);
    restaurarOcultas(7);
    expect(ocultas()).toEqual([]);
    expect(leerPendientes(7)).toEqual({ a: { oculto: 0 }, b: { oculto: 0 } });
    expect(escucha).toHaveBeenCalledTimes(1);
  });

  it('sigue funcionando si el navegador no deja guardar', () => {
    usar({ getItem: () => null, setItem: () => { throw new Error('bloqueado'); } });
    registrarCambios(99, ['a'], { leido: 1 });
    expect([...leerEstado(99).leidas]).toEqual(['a']);
  });
});

describe('aplicarCambios y mismoEstado', () => {
  it('no modifica el estado recibido', () => {
    const base = { leidas: new Set(['a']), ocultas: new Set(['b']) };
    const nuevo = aplicarCambios(base, { b: { oculto: 0 }, c: { leido: 1, oculto: 1 } });
    expect([...nuevo.leidas]).toEqual(['a', 'c']);
    expect([...nuevo.ocultas]).toEqual(['c']);
    expect([...base.ocultas]).toEqual(['b']);
    expect(mismoEstado(base, nuevo)).toBe(false);
    expect(mismoEstado(base, { leidas: new Set(['a']), ocultas: new Set(['b']) })).toBe(true);
  });
});
