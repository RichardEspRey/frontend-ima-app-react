# features/novedades

Las notas de cada versión. `AvisoNovedades` va en el marco de la app y las enseña una vez por
persona y computadora después de actualizar; `DialogoNovedades` las vuelve a abrir desde Mi perfil.

Para agregar notas: una entrada en `model/notas.js` con la versión que se va a publicar, escrita
para quien usa la app. Lo ya visto se guarda en `localStorage` (`ima-novedades-vistas`).
