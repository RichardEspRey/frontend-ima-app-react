import { describe, it, expect, vi } from 'vitest';
import { CAUSA, ErrorServidor, crearReporte, mensajeDeError, seDebeAvisar } from '../errores';
import { conJsonSeguro, escucharConexion, sinConexion, vigilarFetch } from '../conexion';

const API = 'https://ejemplo.test/API';
const respuesta = (texto, status = 200) => new Response(texto, { status });

describe('mensajeDeError', () => {
  it('no enseña errores de programación', () => {
    expect(mensajeDeError(new TypeError("Cannot read properties of undefined (reading 'x')"))).toBe('Ocurrió un error inesperado.');
    expect(mensajeDeError(new SyntaxError('Unexpected token <'), 'No se guardó.')).toBe('No se guardó.');
  });

  it('traduce la caída de red', () => {
    expect(mensajeDeError(new TypeError('Failed to fetch'))).toMatch(/Revisa tu conexión/);
  });

  it('respeta lo que contesta el servidor', () => {
    expect(mensajeDeError(new Error('Ese folio ya existe'))).toBe('Ese folio ya existe');
  });

  it('usa el texto de respaldo cuando no hay mensaje', () => {
    expect(mensajeDeError(null, 'No se pudo cargar.')).toBe('No se pudo cargar.');
    expect(mensajeDeError(new Error(''), 'No se pudo cargar.')).toBe('No se pudo cargar.');
  });
});

describe('seDebeAvisar', () => {
  it('calla cancelaciones y sonidos bloqueados', () => {
    expect(seDebeAvisar(new DOMException('x', 'AbortError'))).toBe(false);
    expect(seDebeAvisar(new DOMException('x', 'NotAllowedError'))).toBe(false);
    expect(seDebeAvisar(undefined)).toBe(false);
    expect(seDebeAvisar(new Error('x'))).toBe(true);
  });
});

describe('crearReporte', () => {
  it('incluye versión, pantalla, usuario y error', () => {
    const texto = crearReporte({ error: new Error('falló'), version: '1.6.7', pantalla: '/finanzas', usuario: 14 });
    expect(texto).toMatch(/1\.6\.7/);
    expect(texto).toMatch(/\/finanzas/);
    expect(texto).toMatch(/Usuario: 14/);
    expect(texto).toMatch(/falló/);
  });
});

describe('conJsonSeguro', () => {
  it('deja pasar un JSON válido aunque el estado sea de error', async () => {
    await expect(conJsonSeguro(respuesta('{"status":"error","message":"no"}', 500)).json()).resolves.toEqual({ status: 'error', message: 'no' });
  });

  it('distingue una respuesta ilegible de un servidor caído', async () => {
    await expect(conJsonSeguro(respuesta('<b>Warning</b>')).json()).rejects.toMatchObject({ causa: CAUSA.RESPUESTA });
    await expect(conJsonSeguro(respuesta('<h1>500</h1>', 500)).json()).rejects.toMatchObject({ causa: CAUSA.SERVIDOR });
  });
});

describe('vigilarFetch', () => {
  it('avisa sin conexión al segundo fallo seguido y se recupera con la primera respuesta', async () => {
    const original = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    const pedir = vigilarFetch(original, API);
    const alCambiar = vi.fn();
    const soltar = escucharConexion(alCambiar);

    await expect(pedir(`${API}/x.php`)).rejects.toBeInstanceOf(ErrorServidor);
    expect(sinConexion()).toBe(false);
    await expect(pedir(`${API}/x.php`)).rejects.toBeInstanceOf(ErrorServidor);
    expect(sinConexion()).toBe(true);

    original.mockResolvedValue(respuesta('{}'));
    await pedir(`${API}/x.php`);
    expect(sinConexion()).toBe(false);
    expect(alCambiar).toHaveBeenCalledTimes(2);
    soltar();
  });

  it('no toca cancelaciones ni otros sitios', async () => {
    const cancelada = new DOMException('x', 'AbortError');
    const pedir = vigilarFetch(vi.fn().mockRejectedValue(cancelada), API);
    await expect(pedir(`${API}/x.php`)).rejects.toBe(cancelada);
    const ajeno = new TypeError('Failed to fetch');
    const pedirAjeno = vigilarFetch(vi.fn().mockRejectedValue(ajeno), API);
    await expect(pedirAjeno('https://otro.test/')).rejects.toBe(ajeno);
    expect(sinConexion()).toBe(false);
  });
});
