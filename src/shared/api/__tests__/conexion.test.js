import { describe, it, expect, vi } from 'vitest'
import { ApiError, CAUSA_ERROR, mensajeDeError } from "../errors"
import { escucharConexion, sinConexion, vigilarFetch } from "../conexion"

const API = 'https://ejemplo.test/API'
const respuesta = (texto, status = 200) => new Response(texto, { status })

describe('mensajeDeError', () => {
  it('no enseña errores de programación', () => {
    expect(mensajeDeError(new TypeError("Cannot read properties of undefined (reading 'x')"))).toBe('Ocurrió un error inesperado.')
    expect(mensajeDeError(new SyntaxError('Unexpected token <'), 'No se guardó.')).toBe('No se guardó.')
  })

  it('traduce la caída de red', () => {
    expect(mensajeDeError(new TypeError('Failed to fetch'))).toMatch(/Revisa tu conexión/)
  })

  it('respeta lo que contesta el servidor', () => {
    expect(mensajeDeError(new Error('Ese folio ya existe'))).toBe('Ese folio ya existe')
  })

  it('usa el texto de respaldo cuando no hay mensaje', () => {
    expect(mensajeDeError(null, 'No se pudo cargar.')).toBe('No se pudo cargar.')
    expect(mensajeDeError(new Error(''), 'No se pudo cargar.')).toBe('No se pudo cargar.')
  })
})

describe('respuestas de la API', () => {
  const pedirCon = (r) => vigilarFetch(vi.fn().mockResolvedValue(r), API)(`${API}/x.php`)

  it('deja pasar un JSON válido aunque el estado sea de error', async () => {
    const r = await pedirCon(respuesta('{"status":"error"}', 500))
    await expect(r.json()).resolves.toEqual({ status: 'error' })
  })

  it('distingue una respuesta ilegible de un servidor caído', async () => {
    await expect((await pedirCon(respuesta('<b>Warning</b>'))).json()).rejects.toMatchObject({ causa: CAUSA_ERROR.RESPUESTA_INVALIDA })
    await expect((await pedirCon(respuesta('<h1>500</h1>', 500))).json()).rejects.toMatchObject({ causa: CAUSA_ERROR.HTTP })
  })
})

describe('vigilarFetch', () => {
  it('avisa sin conexión al segundo fallo seguido y se recupera con la primera respuesta', async () => {
    const original = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))
    const pedir = vigilarFetch(original, API)
    const alCambiar = vi.fn()
    const soltar = escucharConexion(alCambiar)

    await expect(pedir(`${API}/x.php`)).rejects.toBeInstanceOf(ApiError)
    expect(sinConexion()).toBe(false)
    await expect(pedir(`${API}/x.php`)).rejects.toBeInstanceOf(ApiError)
    expect(sinConexion()).toBe(true)

    original.mockResolvedValue(respuesta('{}'))
    await pedir(`${API}/x.php`)
    expect(sinConexion()).toBe(false)
    expect(alCambiar).toHaveBeenCalledTimes(2)
    soltar()
  })

  it('no toca cancelaciones ni otros sitios', async () => {
    const cancelada = new DOMException('x', 'AbortError')
    const pedir = vigilarFetch(vi.fn().mockRejectedValue(cancelada), API)
    await expect(pedir(`${API}/x.php`)).rejects.toBe(cancelada)
    const ajeno = new TypeError('Failed to fetch')
    const pedirAjeno = vigilarFetch(vi.fn().mockRejectedValue(ajeno), API)
    await expect(pedirAjeno('https://otro.test/')).rejects.toBe(ajeno)
    expect(sinConexion()).toBe(false)
  })
})
