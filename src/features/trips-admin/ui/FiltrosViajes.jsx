import { Collapse } from "../../../shared/ui/piezas"
import { ArrowsLeftRightIcon } from "@phosphor-icons/react/dist/csr/ArrowsLeftRight"
import { BuildingsIcon } from "@phosphor-icons/react/dist/csr/Buildings"
import { FunnelSimpleIcon } from "@phosphor-icons/react/dist/csr/FunnelSimple"
import { IdentificationBadgeIcon } from "@phosphor-icons/react/dist/csr/IdentificationBadge"
import { MapPinIcon } from "@phosphor-icons/react/dist/csr/MapPin"
import { PackageIcon } from "@phosphor-icons/react/dist/csr/Package"
import { RadioButtonIcon } from "@phosphor-icons/react/dist/csr/RadioButton"
import { TicketIcon } from "@phosphor-icons/react/dist/csr/Ticket"
import { TruckIcon } from "@phosphor-icons/react/dist/csr/Truck"
import { UserIcon } from "@phosphor-icons/react/dist/csr/User"
import { XIcon } from "@phosphor-icons/react/dist/csr/X"

import { DIRECCION_TODAS } from "../../../entities/trip"
import { Boton } from "../../../shared/ui/controles/boton"
import { CampoOpciones, CampoTexto } from "../../../shared/ui/controles/campo"

const DIRECCIONES = [
  { value: DIRECCION_TODAS, label: "Todas las direcciones" },
  { value: "Going Up", label: "Going Up" },
  { value: "Going Down", label: "Going Down" },
]

const CAMPOS = [
  { clave: "filterTrip", etiqueta: "Trip Number", icono: TicketIcon },
  { clave: "filterDriver", etiqueta: "Driver", icono: UserIcon },
  { clave: "filterTruck", etiqueta: "Truck", icono: TruckIcon },
  { clave: "filterTrailer", etiqueta: "Trailer", icono: PackageIcon },
  { clave: "filterOrigin", etiqueta: "Origin", icono: RadioButtonIcon },
  { clave: "filterDestination", etiqueta: "Destination", icono: MapPinIcon },
  { clave: "filterDirection", etiqueta: "Direction", icono: ArrowsLeftRightIcon, opciones: DIRECCIONES, vacio: DIRECCION_TODAS },
  { clave: "filterCompany", etiqueta: "Company", icono: BuildingsIcon },
  { clave: "filterCI", etiqueta: "CI", icono: IdentificationBadgeIcon, permiso: "factura" },
]

/**
 * La barra de filtros de la lista de viajes, plegable.
 *
 * Los filtros puestos se ven siempre, también con el panel cerrado, y cada uno se
 * quita por separado: así nadie se queda viendo una lista corta sin saber por qué.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.filtros Los valores actuales.
 * @param {Function} props.onFiltroChange Recibe `(campo, valor)`.
 * @param {Function} props.onLimpiar Vacía todos los filtros.
 * @param {boolean} props.abiertos Si el panel está desplegado.
 * @param {Function} props.onAlternar Pliega o despliega el panel.
 * @param {number} props.activos Cuántos filtros están puestos.
 * @param {boolean} props.puedeVerCi Si la persona puede filtrar por CI.
 * @returns {object} La barra renderizada.
 */
export function FiltrosViajes({
  filtros,
  onFiltroChange,
  onLimpiar,
  abiertos,
  onAlternar,
  activos,
  puedeVerCi,
}) {
  const visibles = CAMPOS.filter((campo) => campo.permiso !== "factura" || puedeVerCi)
  const puestos = CAMPOS.filter(
    ({ clave, vacio = "" }) => filtros[clave] && filtros[clave] !== vacio,
  )

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Boton variant="contorno" aria-expanded={abiertos} aria-controls="filtros-viajes" onClick={onAlternar}>
          <FunnelSimpleIcon />
          {abiertos ? "Ocultar filtros" : "Mostrar filtros"}
          {activos > 0 && (
            <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded bg-accion px-1 text-2xs font-semibold text-white">
              {activos}
            </span>
          )}
        </Boton>

        {puestos.map(({ clave, etiqueta, vacio = "" }) => (
          <span key={clave} className="flex h-9 items-center gap-1.5 rounded-md bg-accion-suave pr-1 pl-3 text-sm text-marca-texto">
            {etiqueta}: <span className="font-semibold">{filtros[clave]}</span>
            <button
              type="button"
              data-slot="quitar-filtro"
              aria-label={`Quitar filtro ${etiqueta}`}
              onClick={() => onFiltroChange(clave, vacio)}
              className="flex size-7 items-center justify-center rounded transition-colors hover:bg-surface focus-visible:ring-[3px] focus-visible:ring-anillo"
            >
              <XIcon weight="bold" className="size-3" />
            </button>
          </span>
        ))}
        {activos > 0 && <Boton variant="discreto" onClick={onLimpiar}>Limpiar filtros</Boton>}
      </div>

      <Collapse in={abiertos} unmountOnExit>
        <div
          id="filtros-viajes"
          className="mb-4 grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-x-4 gap-y-3.5 rounded-lg border border-line bg-surface p-4 shadow-1"
        >
          {visibles.map(({ clave, etiqueta, icono, opciones, vacio = "" }) => {
            const comunes = {
              etiqueta,
              icono,
              value: filtros[clave] ?? vacio,
              onChange: (e) => onFiltroChange(clave, e.target.value),
            }
            return opciones ? (
              <CampoOpciones key={clave} opciones={opciones} {...comunes} />
            ) : (
              <CampoTexto key={clave} {...comunes} />
            )
          })}
        </div>
      </Collapse>
    </>
  )
}
