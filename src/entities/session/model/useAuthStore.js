import { create } from "zustand";
import { conTransicion } from "../../../shared/lib/transicion";
import { persist, createJSONStorage } from "zustand/middleware";
import { MENSAJE_CUENTA_DADA_DE_BAJA, sesionDadaDeBaja } from "../../user";
import { notify } from "../../../shared/ui";
import { obtenerPermisosDeSesion } from "../api/permisos";

/**
 * Si dos mapas de permisos dicen lo mismo. Se piden cada 15 segundos; sin esta comparación
 * cada respuesta idéntica volvía a pintar la app.
 *
 * @param {object} a Los permisos guardados.
 * @param {object} b Los que llegaron.
 * @returns {boolean} Si no cambió nada.
 */
const mismosPermisos = (a, b) => {
  const claves = Object.keys(b ?? {});
  return claves.length === Object.keys(a ?? {}).length && claves.every((clave) => a[clave] === b[clave]);
};

/**
 * La sesión: quién entró y qué permisos tiene.
 *
 * `login` pide los permisos antes de anotar a la persona: la pantalla de inicio de sesión
 * se queda a la vista («Entrando…») y la app aparece completa, con un fundido.
 */
export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      userPermissions: {},

      login: async (id, name, type, username) => {
        const userData = { id, name, tipo_usuario: type, username };
        await get().fetchPermissions(id);
        await conTransicion(() => set({ user: userData }));
      },

      logout: () => {
        conTransicion(() => set({ user: null, userPermissions: {} }));
      },

      fetchPermissions: async (userId) => {
        if (!userId) return;
        try {
          const data = await obtenerPermisosDeSesion(userId);

          if (sesionDadaDeBaja(data) && String(get().user?.id) === String(userId)) {
            get().logout();
            notify.aviso(MENSAJE_CUENTA_DADA_DE_BAJA, "Cuenta dada de baja");
            return;
          }

          if (data.status === "success") {
            const permissions = Object.fromEntries(
              (data.features || []).map((f) => [
                f.feature_key,
                f.enabled === 1 || f.enabled === "1",
              ]),
            );
            if (!mismosPermisos(get().userPermissions, permissions)) set({ userPermissions: permissions });
          }
        } catch (error) {
          console.error("Error fetching permissions:", error);
        }
      },
    }),
    {
      name: "auth-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: ({ user, userPermissions }) => ({ user, userPermissions }),
    },
  ),
);
