import { useCallback, useEffect, useMemo, useRef, useState } from "react"

import { planDeEvidencias } from "../../../entities/expense"
import { GRUPOS_ARCHIVO, validarArchivos } from "../../../shared/security"
import { notify } from "../../../shared/ui"

const sinId = (conjunto, id) => {
  const siguiente = new Set(conjunto)
  siguiente.delete(String(id))
  return siguiente
}

const extensionDe = (nombre) => {
  const partes = String(nombre || "").toLowerCase().split(".")
  return partes.length > 1 ? partes.pop() : ""
}

/**
 * Lo que la persona va cambiando en la evidencia de un registro antes de guardar:
 * tickets marcados para quitar y archivos nuevos (que pueden reemplazar a uno).
 *
 * Los archivos se validan con `validarArchivos` (JPG, PNG o PDF, hasta 10 MB, por su
 * contenido). Las vistas previas son URLs del navegador que se liberan al descartarlas
 * o al salir.
 *
 * @param {Array.<object>} tickets Los tickets del registro, con `id`.
 * @returns {{plan: object, reiniciar: Function, galeria: object}} El plan de
 *   `planDeEvidencias`, cómo volver a empezar y las propiedades de la galería.
 */
export function useEvidenciasEditables(tickets) {
  const [quitados, setQuitados] = useState(() => new Set())
  const [nuevos, setNuevos] = useState([])
  const nuevosRef = useRef(nuevos)
  nuevosRef.current = nuevos

  useEffect(() => () => nuevosRef.current.forEach((n) => URL.revokeObjectURL(n.vista)), [])

  const crearNuevos = async (archivos, reemplazaA = null) => {
    const { aceptados, rechazados } = await validarArchivos([...(archivos ?? [])], { grupo: GRUPOS_ARCHIVO.DOCUMENTO })
    if (rechazados.length) notify.aviso(rechazados.map((r) => `${r.archivo.name}: ${r.motivo}`).join(" "))
    return aceptados.map((archivo, i) => ({
      clave: `${Date.now()}-${i}-${archivo.name}`,
      archivo,
      vista: URL.createObjectURL(archivo),
      ext: extensionDe(archivo.name),
      reemplazaA,
    }))
  }

  const onQuitar = (id) => setQuitados((prev) => new Set(prev).add(String(id)))

  const onRestaurar = (id) => {
    setQuitados((prev) => sinId(prev, id))
    setNuevos((prev) => {
      prev.filter((n) => n.reemplazaA === String(id)).forEach((n) => URL.revokeObjectURL(n.vista))
      return prev.filter((n) => n.reemplazaA !== String(id))
    })
  }

  const onReemplazar = async (id, archivos) => {
    const [nuevo] = await crearNuevos([...(archivos ?? [])].slice(0, 1), String(id))
    if (!nuevo) return
    onQuitar(id)
    setNuevos((prev) => [...prev.filter((n) => n.reemplazaA !== String(id)), nuevo])
  }

  const onAgregar = async (archivos) => {
    const lista = await crearNuevos(archivos)
    if (lista.length) setNuevos((prev) => [...prev, ...lista])
  }

  const onDescartarNuevo = (clave) => {
    const nuevo = nuevos.find((n) => n.clave === clave)
    if (!nuevo) return
    URL.revokeObjectURL(nuevo.vista)
    setNuevos((prev) => prev.filter((n) => n.clave !== clave))
    if (nuevo.reemplazaA) setQuitados((prev) => sinId(prev, nuevo.reemplazaA))
  }

  const reiniciar = useCallback(() => {
    nuevosRef.current.forEach((n) => URL.revokeObjectURL(n.vista))
    setNuevos([])
    setQuitados(new Set())
  }, [])

  const plan = useMemo(() => planDeEvidencias({ tickets, quitados: [...quitados], nuevos }), [tickets, quitados, nuevos])

  return {
    plan,
    reiniciar,
    galeria: { tickets, quitados, nuevos, onQuitar, onRestaurar, onReemplazar, onAgregar, onDescartarNuevo },
  }
}
