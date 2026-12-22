/**
 * Encabezado de pantalla: título, descripción y acciones a la derecha.
 *
 * No lleva el rótulo pequeño que antes iba sobre el título: la ruta del
 * encabezado de la app ya dice en qué módulo se está.
 *
 * @param {object} props Propiedades del componente.
 * @param {string} props.titulo Título de la pantalla.
 * @param {string} [props.descripcion] Frase que explica qué se hace aquí.
 * @param {object} [props.acciones] Botones a la derecha.
 * @returns {object} El encabezado renderizado.
 */
export function PageHeader({ titulo, descripcion, acciones }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.015em] text-fg">{titulo}</h1>
        {descripcion && <p className="mt-1 max-w-[75ch] text-sm text-fg-muted">{descripcion}</p>}
      </div>
      {acciones && <div className="flex flex-wrap items-center gap-2">{acciones}</div>}
    </div>
  )
}
