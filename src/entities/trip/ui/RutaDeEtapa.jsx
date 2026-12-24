/**
 * Origen y destino en un renglón, para reconocer una etapa plegada.
 *
 * @param {object} props Propiedades del componente.
 * @param {{origin: string, destination: string}} props.etapa La etapa.
 * @returns {(object|null)} La ruta, o nada si aún no se escribe.
 */
export const RutaDeEtapa = ({ etapa }) => {
  const ruta = [etapa.origin, etapa.destination].filter(Boolean).join(" → ")
  return ruta ? <span className="truncate text-sm text-fg-muted">{ruta}</span> : null
}
