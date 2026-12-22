# features/notifications

La campana de notificaciones y la administración de quién recibe cada aviso (BL firmados e inspecciones).

## Contenido

- `model/useAvisoDeNotificaciones.js` — `useAvisoDeNotificaciones`
- `model/useAvisosDerivados.js` — `PESTANA_DESPACHO`, `INTERVALO_MANTENIMIENTO_MS`, `INTERVALO_VIAJES_MS`, `consultarAvisosDeProgramacion`, `consultarAvisosDeDespacho`, `useAvisosDerivados`… (9)
- `model/categorias.js` — `SECCIONES_DE_AVISO`, `CATEGORIAS_DE_AVISO`, `nombreDe`, `buscarPersonas`, `unirPersonas`, `usePersonasDeAvisos`
- `model/useCampanaNotificaciones.js` — `FILTRO_CAMPANA`, `INTERVALO_INSPECCIONES_MS`, `INTERVALO_SUSCRIPCION_MS`, `sinOcultas`, `useCampanaNotificaciones`
- `model/estadoDeAvisos.js` — `leerEstado`, `registrarCambios`, `aplicarCambios`, `sincronizarEstado`, `restaurarOcultas`: la copia en el navegador de lo leído y lo quitado, y lo que falta por enviar
- `model/useEstadoDeAvisos.js` — `useEstadoDeAvisos`: ese estado para la campana, compartido entre navegadores
- `model/avisosPublicados.js` — `useAvisosPublicados`: la campana publica aquí sus avisos ya presentados para que Inicio los lea sin pedirlos otra vez
- `model/familias.js` — `FAMILIAS_AVISO`, `TITULO_TIPO_AVISO`, `familiaDeTipo`, `agruparAvisosPorFamilia`: el resumen de Inicio por familia (las secciones del Administrador)
- `ui/CampanaNotificaciones.jsx` — `CampanaNotificaciones`
- `ui/SuscriptoresDeAvisos.jsx` — `SuscriptoresDeAvisos`

Pruebas: `useAvisoDeNotificaciones.test.jsx`, `categorias.test.js`, `sinOcultas.test.js`, `estadoDeAvisos.test.js`, `useEstadoDeAvisos.test.jsx`, `familias.test.js`.

## Cómo funciona

- `useCampanaNotificaciones` filtra entre todas, sin leer y leídas. Abrir una la marca leída; la ✕ la quita (`sinOcultas`).
- Lo leído y lo quitado se guarda en la cuenta (`Notifications.php`, SQL 038) con copia en el navegador: marcar es inmediato y se envía después. Sin conexión, o sin esas operaciones en el servidor, funciona como antes, por navegador. Se conservan 2,000 por persona.
- La campana junta los BL firmados con las inspecciones que llegan a Reparaciones, solo para quien está en la lista de Inspecciones (`mtto.php` · `getSuscriptoresInspeccion`). El clic en una inspección abre Reparaciones en Inspecciones, con su lado (`?lado=`).
- Notificaciones manager pinta una tarjeta por aviso (`CATEGORIAS_DE_AVISO`): cómo se ve, quién lo recibe, quitar y agregar. «Administrar» está arriba del panel de la campana.
- `useAvisoDeNotificaciones` anuncia también las inspecciones nuevas, pero no las que ya estaban al entrar.
- `useAvisoDeNotificaciones` reproduce el sonido sin arriesgar la app si el navegador lo bloquea.

## Quién lo usa

`app/layout`, `pages/inicio`, `pages/notificaciones`
