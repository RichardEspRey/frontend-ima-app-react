# entities/user

Los usuarios del sistema y sus permisos por plataforma.

## Contenido

- `api/permisos.js` — `PLATAFORMA`, `obtenerPermisosUsuario`, `cambiarPermisoUsuario`, `usePermisosUsuario`, `useCambiarPermisoUsuario`
- `api/usuarios.js` — `obtenerUsuarios`, `crearUsuario`, `actualizarUsuario`, `darDeBaja`, `reactivarUsuario`, `useUsuarios`, `useCrearUsuario`, `useActualizarUsuario`, `useDarDeBaja`, `useReactivarUsuario`
- `model/baja.js` — `motivoParaNoDarDeBaja`, `motivoParaNoReactivar`, `textoDeBaja`, `sesionDadaDeBaja` y los textos de la baja
- `model/usuario.js` — `TIPO_USUARIO_API`, `esquemaUsuario`, `normalizarUsuarios`, `estaActivo`, `validarFormularioUsuario`

- `model/perfil.js` — `iniciales`, `nombreDeRol`, `fechaLarga`, `antiguedad`, `seccionesConAcceso`, `permisosEncendidos` (Mi perfil y menú de la cuenta)

Pruebas: `usuario.test.js`, `perfil.test.js`, `baja.test.js`.

## Endpoints que consume

| Endpoint | op | Función |
|---|---|---|
| `features.php` | `get_all_user_features` | `obtenerPermisosUsuario()` |
| `features.php` | `toggle_user_feature` | `cambiarPermisoUsuario()` |
| `features.php` | `get_users` | `obtenerUsuarios()` |
| `features.php` | `create_user` | `crearUsuario()` |
| `features.php` | `update_user` | `actualizarUsuario()` |
| `features.php` | `dar_de_baja` | `darDeBaja()` |
| `features.php` | `reactivar_usuario` | `reactivarUsuario()` |

## Reglas de negocio

- La lista de usuarios se lee sin contraseñas.
- Cambiar un permiso usa actualización optimista: la casilla responde al instante y se revierte si la API falla.
- `type` solo admite los valores de `TIPO_USUARIO_API` al crear o editar.
- **Dar de baja no borra la cuenta** (SQL 029): queda con `active = 0`, `baja_fecha`, `baja_por` y `baja_motivo`, y se reactiva con sus permisos. Solo un Admin, nadie a sí mismo y siempre queda un Admin activo; el servidor repite las reglas.
- Una cuenta dada de baja no entra (`Auth.php#new_login` responde `code=cuenta_dada_de_baja`) y, si tenía la sesión abierta, `useAuthStore` la cierra cuando `get_user_features` trae `active = 0`.

## Quién lo usa

`features/access-manager`, `pages/accesos`
