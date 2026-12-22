import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Swal from '@/components/ui/dialogo';
import { extensionDe, planDeEvidencias, separarArchivos } from '../utils/evidencias';

const sinId = (conjunto, id) => {
  const siguiente = new Set(conjunto);
  siguiente.delete(String(id));
  return siguiente;
};

export function useEvidenciasEditables(tickets) {
  const [quitados, setQuitados] = useState(() => new Set());
  const [nuevos, setNuevos] = useState([]);
  const nuevosRef = useRef(nuevos);
  nuevosRef.current = nuevos;

  useEffect(() => () => nuevosRef.current.forEach((n) => URL.revokeObjectURL(n.vista)), []);

  const crearNuevos = (archivos, reemplazaA = null) => {
    const { aceptados, rechazados } = separarArchivos(archivos);
    if (rechazados.length) Swal.fire({ icon: 'warning', title: 'Archivos no aceptados', text: rechazados.join(' ') });
    return aceptados.map((archivo, i) => ({
      clave: `${Date.now()}-${i}-${archivo.name}`,
      archivo,
      vista: URL.createObjectURL(archivo),
      ext: extensionDe(archivo.name),
      reemplazaA,
    }));
  };

  const onQuitar = (id) => setQuitados((prev) => new Set(prev).add(String(id)));

  const onRestaurar = (id) => {
    setQuitados((prev) => sinId(prev, id));
    setNuevos((prev) => {
      prev.filter((n) => n.reemplazaA === String(id)).forEach((n) => URL.revokeObjectURL(n.vista));
      return prev.filter((n) => n.reemplazaA !== String(id));
    });
  };

  const onReemplazar = (id, archivos) => {
    const [nuevo] = crearNuevos(Array.from(archivos || []).slice(0, 1), String(id));
    if (!nuevo) return;
    onQuitar(id);
    setNuevos((prev) => [...prev.filter((n) => n.reemplazaA !== String(id)), nuevo]);
  };

  const onAgregar = (archivos) => {
    const lista = crearNuevos(archivos);
    if (lista.length) setNuevos((prev) => [...prev, ...lista]);
  };

  const onDescartarNuevo = (clave) => {
    const nuevo = nuevos.find((n) => n.clave === clave);
    if (!nuevo) return;
    URL.revokeObjectURL(nuevo.vista);
    setNuevos((prev) => prev.filter((n) => n.clave !== clave));
    if (nuevo.reemplazaA) setQuitados((prev) => sinId(prev, nuevo.reemplazaA));
  };

  const reiniciar = useCallback(() => {
    nuevosRef.current.forEach((n) => URL.revokeObjectURL(n.vista));
    setNuevos([]);
    setQuitados(new Set());
  }, []);

  const plan = useMemo(() => planDeEvidencias({ tickets, quitados: [...quitados], nuevos }), [tickets, quitados, nuevos]);

  return {
    plan,
    reiniciar,
    galeria: { tickets, quitados, nuevos, onQuitar, onRestaurar, onReemplazar, onAgregar, onDescartarNuevo },
  };
}
