# `formularios.php`: diesel e inspección final desde el teléfono (2026-12-28)

- `edit_diesel`: si `estado`, `fleetone` o `periodo` no vienen en la petición, se conserva lo guardado. La app móvil
  no los manda. Si vienen vacíos se guardan vacíos, como siempre.
- `I_CL`: los seis puntos del checklist (`I_Motor`, `I_Exterior`, `I_Neumaticos`, `I_Cabina`, `I_Remolque`, `I_Otro`)
  se insertan directo en su tabla. El parámetro de `crud_inspeccion_final` corta a 100 letras y la columna admite 250.
  Las demás opciones siguen por el procedimiento.

Las respuestas no cambian, así que sirve con todas las versiones. Probado en el ambiente local.
