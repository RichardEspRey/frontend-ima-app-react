import { create } from "zustand"

/**
 * Copia de lo que enseña la campana, para que Inicio la lea sin volver a pedirla.
 *
 * La campana es quien consulta y sondea las fuentes; al cambiar su lista la
 * publica aquí ya presentada (`aspecto`, `titulo`, `subtitulo`, `leida`…), junto
 * con la función que abre un aviso igual que un clic en la campana. Viene de
 * `useAvisosStore` de main 1.6.6.
 *
 * @returns {{avisos: Array.<object>, abrir: ?Function, publicar: Function}} El estado.
 */
export const useAvisosPublicados = create((set) => ({
  avisos: [],
  abrir: null,
  publicar: (avisos, abrir) => set({ avisos, abrir }),
}))
