import { create } from 'zustand';

export const LLAVE_TEMA = 'ima-tema';

const consulta = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

const leerModo = () => {
  try {
    return localStorage.getItem(LLAVE_TEMA) || 'light';
  } catch {
    return 'light';
  }
};

const guardarModo = (modo) => {
  try {
    localStorage.setItem(LLAVE_TEMA, modo);
    return true;
  } catch {
    return false;
  }
};

const resolver = (modo) => {
  if (modo === 'system') return consulta?.matches ? 'dark' : 'light';
  return modo === 'dark' ? 'dark' : 'light';
};

const pintar = (esquema) => {
  if (typeof document !== 'undefined') document.documentElement.setAttribute('data-theme', esquema);
};

export const useTema = create((set) => ({
  modo: leerModo(),
  esquema: resolver(leerModo()),
  cambiarModo: (modo) => {
    guardarModo(modo);
    const esquema = resolver(modo);
    pintar(esquema);
    set({ modo, esquema });
  },
}));

pintar(useTema.getState().esquema);

consulta?.addEventListener?.('change', () => {
  const { modo } = useTema.getState();
  if (modo !== 'system') return;
  const esquema = resolver(modo);
  pintar(esquema);
  useTema.setState({ esquema });
});
