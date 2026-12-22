# entities/session

El inicio de sesión contra `Auth.php`.

## Contenido

- `api/auth.js` — `iniciarSesion`
- `api/permisos.js` — `obtenerPermisosDeSesion`
- `model/credenciales.js` — `validarCredenciales`
- `model/useAuthStore.js` — `useAuthStore`

Pruebas: `credenciales.test.js`.

## Endpoints que consume

| Endpoint | op | Función |
|---|---|---|
| `Auth.php` | `new_login` | `iniciarSesion()` |
| `features.php` | `get_user_features` | `obtenerPermisosDeSesion()` |

## Reglas de negocio

- La API responde lo mismo si el usuario no existe o si la contraseña está mal: es lo correcto, para no revelar qué usuarios existen.
- Se valida que estén los dos campos antes de pedirle nada al servidor.

## Quién lo usa

`app/layout`, `app/navigation`, `app/providers`, `features/expense-manager`, `features/ventas`, `main.jsx`, `pages/accesos`, `pages/bitacora`, `pages/finanzas`, `pages/gastos`, `pages/kpis`, `pages/login`, `pages/mantenimientos`, `pages/perfil`, `pages/unidades`, `pages/viajes`
