import { create } from "zustand";

/**
 * Copia de lo que muestra la campana (NotificationBell), que es quien consulta y
 * sondea las fuentes. Home lee de aquí para no duplicar peticiones.
 *
 * Cada aviso: { id, tipo, aspecto, titulo, subtitulo, detalle, destino, created_at, leida }
 */
export const useAvisosStore = create((set) => ({
  avisos: [],
  abrir: null,
  marcarTodas: null,
  publicar: (avisos, abrir, marcarTodas) => set({ avisos, abrir, marcarTodas }),
}));
