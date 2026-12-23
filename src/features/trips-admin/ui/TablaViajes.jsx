import { TruckIcon } from "@phosphor-icons/react/dist/csr/Truck"

import { TripRow } from "./TripRow"
import { API_BASE } from "../../../shared/config/env"
import { AnuncioCarga, Paginacion, SIN_DATOS } from "../../../shared/ui"
import { Boton } from "../../../shared/ui/controles/boton"
import { Encabezado, FilaVacia, FilasCargando, Tabla, Th } from "../../../shared/ui/controles/tabla"
import { documentosFaltantesDeViaje, urlDocumento } from "../model/documentos"

/**
 * La tabla de viajes, con las columnas que corresponden a la pestaña.
 *
 * Las de próximos y despacho enseñan los documentos que faltan en lugar de las
 * fechas. Lo demás que cambia por pestaña o por permiso —copiar, reactivar,
 * editar— va dentro de Acciones, que se queda a la vista al desplazar.
 *
 * @param {object} props Propiedades del componente.
 * @param {Array} props.viajes Los viajes de la página actual.
 * @param {number} props.total Cuántos viajes hay en total.
 * @param {boolean} props.cargando Si se están pidiendo.
 * @param {boolean} [props.fallo=false] Si la lista está vacía porque la carga falló.
 * @param {object} props.vista En qué pestaña y con qué permisos se está, y si hay filtros puestos.
 * @param {Function} props.onLimpiarFiltros Quita los filtros, desde la tabla vacía.
 * @param {object} props.paginacion Página, tamaño y sus manejadores.
 * @param {object} props.acciones Los manejadores de cada acción de fila.
 * @returns {object} La tabla renderizada.
 */
export function TablaViajes({ viajes = [], total, cargando, fallo = false, vista, onLimpiarFiltros, paginacion, acciones }) {
  const { conDocumentos, enRuta, proximos, despacho, finalizados, esAdmin, filtrando } = vista
  const columnas = conDocumentos ? 8 : 9

  return (
    <Tabla
      fijarUltima
      aria-busy={cargando}
      pie={
        <Paginacion
          pagina={paginacion.pagina}
          porPagina={paginacion.porPagina}
          total={total}
          onPagina={paginacion.onPaginaChange}
          onPorPagina={paginacion.onPorPaginaChange}
          sinMarco
        />
      }
    >
      <Encabezado>
        <Th><span className="sr-only">Etapas</span></Th>
        <Th>Trip</Th>
        <Th>Driver(s)</Th>
        <Th>Camión</Th>
        <Th>Caja</Th>
        {!conDocumentos && <Th>Salida</Th>}
        {conDocumentos && <Th>Docs. faltantes</Th>}
        <Th>Estatus</Th>
        {!conDocumentos && <Th>Regreso</Th>}
        <Th className="text-right">Acciones</Th>
      </Encabezado>

      <tbody>
        {cargando ? (
          <>
            <tr><td colSpan={columnas}><AnuncioCarga /></td></tr>
            <FilasCargando columnas={columnas} />
          </>
        ) : viajes.length === 0 ? (
          <FilaVacia
            columnas={columnas}
            icono={TruckIcon}
            titulo={fallo ? SIN_DATOS : "No hay viajes en esta pestaña"}
            texto={filtrando && !fallo ? "Ningún viaje coincide con los filtros." : undefined}
            accion={filtrando && !fallo && <Boton size="sm" variant="contorno" onClick={onLimpiarFiltros}>Limpiar filtros</Boton>}
          />
        ) : (
          viajes.map((viaje) => {
            const { total: faltantes, lista } = documentosFaltantesDeViaje(viaje)
            return (
              <TripRow
                key={viaje.trip_id}
                trip={viaje}
                isAdmin={esAdmin}
                canSpecialEdit={vista.puedeEdicionEspecial}
                canManageInvoice={vista.puedeFacturar}
                isCompletedTab={finalizados}
                isDespachoTab={despacho}
                isUpcomingTab={proximos}
                isEnRutaTab={enRuta}
                showDocsColumn={conDocumentos}
                documentosFaltantes={faltantes}
                documentosFaltantesLista={lista}
                getDocumentUrl={(ruta) => urlDocumento(ruta, API_BASE)}
                colSpanOverride={columnas}
                {...acciones}
              />
            )
          })
        )}
      </tbody>
    </Tabla>
  )
}
