import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import Swal from '@/components/ui/dialogo';
import { MENSAJE_CUENTA_DADA_DE_BAJA, sesionDadaDeBaja } from "../utils/bajaUsuarios";

const apiHost = import.meta.env.VITE_API_HOST;
const ADMIN_TYPES = new Set(["admin"]);

export const mismosPermisos = (a, b) => {
  const claves = Object.keys(b ?? {});
  return claves.length === Object.keys(a ?? {}).length && claves.every((clave) => a[clave] === b[clave]);
};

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
          const fd = new FormData();
          fd.append("op", "get_user_features");
          fd.append("user_id", userId);
          fd.append("app", "Desktop");

          const res = await fetch(`${apiHost}/features.php`, {
            method: "POST",
            body: fd,
          });
          const data = await res.json();

          if (sesionDadaDeBaja(data) && String(get().user?.id) === String(userId)) {
            get().logout();
            Swal.fire({
              icon: "warning",
              title: "Cuenta dada de baja",
              text: MENSAJE_CUENTA_DADA_DE_BAJA,
              confirmButtonColor: "var(--accion)",
            });
            return;
          }

          if (data.status === "success") {
            // Convierte [{feature_key, enabled}] → { feature_key: bool }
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

      // featureKey: string from menuConfig (preferred). sectionName: fallback by name.
      checkAccess: (sectionName, menuConfigTree, featureKey) => {
        const { user, userPermissions } = get();
        if (!user) return false;
        if (ADMIN_TYPES.has(user.tipo_usuario.toLowerCase())) return true;

        const lookupKey = featureKey ?? sectionName;
        if (userPermissions[lookupKey] !== undefined) {
          return userPermissions[lookupKey] === true;
        }

        const findRoleInTree = (items) => {
          for (let item of items) {
            if (item.name === sectionName)
              return item.rolesPermitidos?.includes(user.tipo_usuario);
            if (item.subItems) {
              const found = findRoleInTree(item.subItems);
              if (found !== undefined) return found;
            }
          }
          return undefined;
        };

        return findRoleInTree(menuConfigTree) === true;
      },
    }),
    {
      name: "auth-storage",
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
