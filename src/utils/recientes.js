import { useMemo, useSyncExternalStore } from 'react';

export const MAXIMO_RECIENTES = 5;
export const MINIMO_DE_OPCIONES = 8;

let obtenerUsuario = () => null;
const oyentes = new Set();

export const configurarRecientes = (ajustes) => {
  obtenerUsuario = ajustes.obtenerUsuario;
};

const llave = () => `ima_recientes_${obtenerUsuario() ?? 'sin_sesion'}`;

const leerTexto = () => {
  try {
    return localStorage.getItem(llave()) || '';
  } catch {
    return '';
  }
};

const interpretar = (texto) => {
  try {
    const guardado = JSON.parse(texto || '{}');
    return { listas: guardado?.listas ?? {}, ultimos: guardado?.ultimos ?? {} };
  } catch {
    return { listas: {}, ultimos: {} };
  }
};

const guardar = (cambiar) => {
  try {
    localStorage.setItem(llave(), JSON.stringify(cambiar(interpretar(leerTexto()))));
  } catch {
    return;
  }
  oyentes.forEach((avisar) => avisar());
};

const deLista = (texto, lista) => {
  const valores = interpretar(texto).listas[lista];
  return Array.isArray(valores) ? valores : [];
};

export const leerRecientes = (lista) => deLista(leerTexto(), lista);

export const anotarReciente = (lista, valor) => {
  if (valor === undefined || valor === null || valor === '') return;
  const nuevo = String(valor);
  guardar((todo) => ({
    ...todo,
    listas: { ...todo.listas, [lista]: [nuevo, ...deLista(leerTexto(), lista).filter((v) => v !== nuevo)].slice(0, MAXIMO_RECIENTES) },
  }));
};

export const leerUltimo = (nombre, permitidos) => {
  const valor = interpretar(leerTexto()).ultimos[nombre];
  return permitidos.includes(valor) ? valor : null;
};

export const guardarUltimo = (nombre, valor) => {
  if (!valor) return;
  guardar((todo) => ({ ...todo, ultimos: { ...todo.ultimos, [nombre]: valor } }));
};

export const separarRecientes = (opciones, valores) => {
  if (opciones.length <= MINIMO_DE_OPCIONES) return { recientes: [], resto: opciones };
  const recientes = valores.map((valor) => opciones.find((o) => String(o.value) === valor)).filter(Boolean);
  return { recientes, resto: opciones.filter((o) => !recientes.includes(o)) };
};

const escuchar = (avisar) => {
  oyentes.add(avisar);
  return () => oyentes.delete(avisar);
};

export const useRecientes = (lista, opciones) => {
  const texto = useSyncExternalStore(escuchar, leerTexto);
  return useMemo(
    () => (lista ? separarRecientes(opciones, deLista(texto, lista)) : { recientes: [], resto: opciones }),
    [lista, opciones, texto]
  );
};
