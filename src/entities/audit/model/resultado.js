import { etiquetaCampo } from "./historial"

/** Cómo terminó una acción, ya interpretado. */
export const RESULTADO = { CORRECTO: "correcto", ERROR: "error", SIN_PROBLEMA: "sin_problema", SIN_DATO: "sin_dato" }

const listaDeCampos = (texto) => {
  const nombres = texto.split(",").map((campo) => campo.trim()).filter(Boolean).map((campo) => etiquetaCampo(campo).toLowerCase())
  return nombres.length > 1 ? `${nombres.slice(0, -1).join(", ")} y ${nombres.at(-1)}` : nombres.join("")
}

const FALSOS = [
  {
    op: "Auth.php#save_push_token",
    patron: /incorrectos/i,
    motivo: "El teléfono sí quedó registrado.",
    consejo: "El servidor contesta «error» en esta acción aunque la guarde. No hay que hacer nada.",
  },
]

const CASOS = [
  {
    patron: /usuario o contrase.+ incorrectos/i,
    motivo: "La cuenta o la contraseña no coinciden.",
    consejo: "La persona no entró. Si olvidó su contraseña, un administrador puede ponerle otra.",
  },
  {
    patron: /no se encontr. push_token/i,
    motivo: "El operador no recibió el aviso: su teléfono no está registrado.",
    consejo: "Pídele que entre a la app móvil y permita las notificaciones. Mientras tanto, avísale por otro medio.",
  },
  {
    patron: /datos incompletos para la etapa #(\d+).*obligatorios:\s*(.+)$/i,
    motivo: ([, etapa, campos]) => `Faltaron datos en la etapa ${etapa}: ${listaDeCampos(campos)}.`,
    consejo: "Completa esos campos en el viaje y guarda otra vez.",
  },
  {
    patron: /etapa de millaje #(\d+).*millas es obligatorio/i,
    motivo: ([, etapa]) => `Faltaron las millas de la etapa ${etapa}.`,
    consejo: "Escribe las millas en el viaje y guarda otra vez.",
  },
  {
    patron: /no se pudo insertar la nueva etapa #(\d+)/i,
    motivo: ([, etapa]) => `No se pudo agregar la etapa ${etapa} al viaje.`,
    consejo: "Abre el viaje, revisa qué etapas quedaron y agrega la que falte.",
  },
  {
    patron: /idSubcategoria.*null given/i,
    motivo: "Un concepto del gasto iba sin subcategoría.",
    consejo: "Elige la subcategoría de cada concepto. Antes de capturarlo otra vez, revisa que el gasto no esté ya en la lista.",
  },
  {
    patron: /cannot delete or update a parent row|\b1451\b/i,
    motivo: "No se pudo cambiar o borrar porque otro registro lo está usando.",
    consejo: "Por ejemplo, un artículo que ya tiene movimientos de inventario. Revisa esos registros antes de intentarlo otra vez.",
  },
  {
    patron: /duplicate entry|\b1062\b/i,
    motivo: "Ya existía un registro con esos datos.",
    consejo: "Búscalo antes de capturarlo otra vez.",
  },
  {
    patron: /no tienes permiso|solo un administrador/i,
    motivo: "La persona no tiene permiso para esta acción.",
    consejo: "Si debe tenerlo, un administrador lo enciende en el Gestor de accesos.",
  },
  {
    patron: /no se sabe qui.n/i,
    motivo: "El servidor no supo quién lo hacía.",
    consejo: "Hay que cerrar sesión, volver a entrar e intentarlo de nuevo.",
  },
  {
    patron: /(operaci.n|opci.n).*(no v.lida|inv.lida|no valida|no reconocida)/i,
    motivo: "La app pidió algo que el servidor no conoce.",
    consejo: "Suele pasar cuando la app y el servidor son de versiones distintas. Si se repite, avisa a soporte.",
  },
  {
    patron: /no se pudo conectar|server has gone away|too many connections|lock wait timeout/i,
    motivo: "La base de datos no respondió en ese momento.",
    consejo: "Hay que intentarlo de nuevo más tarde.",
  },
  {
    op: "formularios.php#I_diesel",
    patron: /^error$/i,
    motivo: "El servidor no aceptó la carga de diesel y no dijo por qué.",
    consejo: "Revisa el odómetro contra las otras cargas del viaje. Si falta la carga, captúrala desde la oficina.",
  },
  {
    patron: /SQLSTATE|must be of type|fallo de php|undefined|exception/i,
    motivo: "Falló el sistema, no la persona.",
    consejo: "Revisa si el registro quedó guardado. Si se repite, manda a soporte el mensaje del servidor.",
  },
]

const buscar = (casos, fila) => {
  const clave = `${fila.archivo}#${fila.op}`
  const mensaje = String(fila.mensaje || "").trim()
  for (const caso of casos) {
    const encontrado = (!caso.op || caso.op === clave) && mensaje.match(caso.patron)
    if (encontrado) {
      return { motivo: typeof caso.motivo === "function" ? caso.motivo(encontrado) : caso.motivo, consejo: caso.consejo }
    }
  }
  return null
}

/**
 * Cómo terminó una acción. Separa los errores de los que el servidor reporta aunque sí guardó.
 *
 * @param {object} fila Un renglón de la bitácora.
 * @returns {string} Uno de `RESULTADO`.
 */
export const resultadoDe = (fila) => {
  if (fila?.resultado === "success") return RESULTADO.CORRECTO
  if (fila?.resultado !== "error") return RESULTADO.SIN_DATO
  return buscar(FALSOS, fila) ? RESULTADO.SIN_PROBLEMA : RESULTADO.ERROR
}

/**
 * Por qué no salió bien una acción y qué hacer, en palabras de la oficina.
 *
 * @param {object} fila Un renglón de la bitácora.
 * @returns {(object|null)} `{ motivo, consejo }`, o `null` si salió bien.
 */
export const explicarResultado = (fila) => {
  if (fila?.resultado === "success") return null
  if (fila?.resultado !== "error") {
    return { motivo: "El servidor no confirmó si salió bien.", consejo: "Revisa si el registro quedó guardado." }
  }
  const conocido = buscar(FALSOS, fila) || buscar(CASOS, fila)
  if (conocido) return conocido
  const mensaje = String(fila.mensaje || "").trim()
  const diceAlgo = mensaje && !/^error\.?$/i.test(mensaje)
  return {
    motivo: diceAlgo ? mensaje : "El servidor no pudo completar la acción y no dijo por qué.",
    consejo: "Revisa si el registro quedó guardado antes de capturarlo otra vez.",
  }
}

/** Qué quiere decir cada resultado, para la ayuda de la pantalla. */
export const SIGNIFICADO = [
  { valor: RESULTADO.CORRECTO, texto: "El servidor confirmó que la acción se completó." },
  {
    valor: RESULTADO.ERROR,
    texto: "La acción no se completó y normalmente no se guardó nada. Lo más común es que falte un dato, que la contraseña no coincida o que la persona no tenga permiso. No siempre es una falla del sistema: abre el renglón para ver el motivo y qué hacer.",
  },
  { valor: RESULTADO.SIN_PROBLEMA, texto: "El servidor contestó «error», pero se sabe que la acción sí se guardó." },
  { valor: RESULTADO.SIN_DATO, texto: "El servidor no dijo si salió bien." },
]

const pesoDe = (bytes) => (bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`)

/**
 * El valor de un dato enviado. Los archivos se leen como nombre y tamaño.
 *
 * @param {string} clave El campo.
 * @param {string} valor Lo que se guardó.
 * @returns {string} El texto.
 */
export const textoDeDato = (clave, valor) => {
  if (clave !== "_archivos") return valor
  try {
    return JSON.parse(valor).map((archivo) => `${archivo.nombre} (${pesoDe(archivo.bytes)})`).join(", ")
  } catch {
    return valor
  }
}
