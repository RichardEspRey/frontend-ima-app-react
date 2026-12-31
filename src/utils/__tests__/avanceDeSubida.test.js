import { afterEach, describe, expect, it, vi } from 'vitest';
import { enviarConAvance, estadoDeSubida, seguirSubida, textoDeSubida } from '../avanceDeSubida';
import { esFaltaDeConexion } from '../errores';

const fdCon = (...tamanos) => {
  const fd = new FormData();
  fd.append('op', 'Alta');
  tamanos.forEach((n, i) => fd.append(`doc_${i}`, new Blob(['x'.repeat(n)]), `${i}.pdf`));
  return fd;
};

describe('estadoDeSubida', () => {
  const tamanos = [100, 300, 100];

  it('dice en qué documento va según lo que ya se envió', () => {
    expect(estadoDeSubida(tamanos, 0, 550)).toEqual({ numero: 1, total: 3, porcentaje: 0, termino: false });
    expect(estadoDeSubida(tamanos, 149, 550).numero).toBe(1);
    expect(estadoDeSubida(tamanos, 150, 550).numero).toBe(2);
    expect(estadoDeSubida(tamanos, 450, 550).numero).toBe(3);
  });

  it('solo llega a 100 cuando salió todo', () => {
    expect(estadoDeSubida(tamanos, 549, 550)).toMatchObject({ porcentaje: 99, termino: false });
    expect(estadoDeSubida(tamanos, 550, 550)).toMatchObject({ porcentaje: 100, termino: true });
  });
});

describe('textoDeSubida', () => {
  it('cuenta los documentos y al final avisa que está guardando', () => {
    expect(textoDeSubida({ numero: 2, total: 5 })).toBe('Subiendo 2 de 5 documentos');
    expect(textoDeSubida({ numero: 1, total: 1 })).toBe('Subiendo documento…');
    expect(textoDeSubida({ numero: 5, total: 5, termino: true })).toBe('Guardando…');
  });
});

describe('seguirSubida', () => {
  it('no hace nada sin documentos o sin a quién avisar', () => {
    const avisar = vi.fn();
    expect(seguirSubida(fdCon(), avisar)).toEqual({});
    expect(seguirSubida(fdCon(10))).toEqual({});
    expect(avisar).not.toHaveBeenCalled();
  });

  it('avisa al empezar y solo cuando algo cambia', () => {
    const avisar = vi.fn();
    const { alAvanzar } = seguirSubida(fdCon(100, 100), avisar);
    alAvanzar(120, 220);
    alAvanzar(120, 220);
    alAvanzar(220, 220);
    expect(avisar.mock.calls.map(([e]) => [e.numero, e.termino])).toEqual([[1, false], [2, false], [2, true]]);
  });
});

describe('enviarConAvance', () => {
  let ultima;
  class Falsa {
    constructor() { this.upload = {}; ultima = this; }
    open(metodo, url) { this.pedido = [metodo, url]; }
    send(cuerpo) { this.cuerpo = cuerpo; }
    abort() { this.onabort(); }
  }
  afterEach(() => vi.unstubAllGlobals());
  const enviar = (opciones) => {
    vi.stubGlobal('XMLHttpRequest', Falsa);
    return enviarConAvance('http://x.test/a.php', { body: 'op=Alta', alAvanzar: vi.fn(), ...opciones });
  };

  it('entrega la respuesta como fetch y reporta el avance', async () => {
    const alAvanzar = vi.fn();
    const promesa = enviar({ alAvanzar });
    ultima.upload.onprogress({ lengthComputable: true, loaded: 5, total: 10 });
    Object.assign(ultima, { status: 200, statusText: 'OK', responseText: '{"status":"success"}' });
    ultima.onload();
    const respuesta = await promesa;
    expect(respuesta.ok).toBe(true);
    expect(await respuesta.json()).toEqual({ status: 'success' });
    expect(alAvanzar).toHaveBeenCalledWith(5, 10);
    expect(ultima.pedido).toEqual(['POST', 'http://x.test/a.php']);
  });

  it('una caída de red o un tiempo agotado cuentan como falta de conexión', async () => {
    const caida = enviar();
    ultima.onerror();
    expect(esFaltaDeConexion(await caida.catch((e) => e))).toBe(true);

    const control = new AbortController();
    const lenta = enviar({ signal: control.signal });
    control.abort(new DOMException('tarde', 'TimeoutError'));
    expect(esFaltaDeConexion(await lenta.catch((e) => e))).toBe(true);
  });
});
