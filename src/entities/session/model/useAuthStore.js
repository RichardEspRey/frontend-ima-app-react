import { create } from "zustand";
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
 * `loading` no se guarda en disco. Si la app se cerraba mientras pedía los permisos,
 * quedaba guardado en `true` y la siguiente vez abría en blanco, sin nadie que lo
 * regresara a `false`; por eso al leer lo guardado también se ignora.
 */
export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      userPermissions: {},
      loading: false,

      login: async (id, name, type, username) => {
        const userData = { id, name, tipo_usuario: type, username };
        set({ user: userData, loading: true });
        await get().fetchPermissions(id);
      },

      logout: () => {
        set({ user: null, userPermissions: {}, loading: false });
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
        } finally {
          if (get().loading) set({ loading: false });
        }
      },
    }),
    {
      name: "auth-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: ({ user, userPermissions }) => ({ user, userPermissions }),
      merge: (guardado, actual) => ({ ...actual, ...guardado, loading: false }),
    },
  ),
);
