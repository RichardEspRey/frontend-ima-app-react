import { useState } from 'react';
import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react/dist/csr/ArrowCounterClockwise';
import { CaretRightIcon } from '@phosphor-icons/react/dist/csr/CaretRight';
import { CheckCircleIcon } from '@phosphor-icons/react/dist/csr/CheckCircle';
import { ClipboardTextIcon } from '@phosphor-icons/react/dist/csr/ClipboardText';
import { ClockCounterClockwiseIcon } from '@phosphor-icons/react/dist/csr/ClockCounterClockwise';
import { CopyIcon } from '@phosphor-icons/react/dist/csr/Copy';
import { DotsThreeVerticalIcon } from '@phosphor-icons/react/dist/csr/DotsThreeVertical';
import { FileTextIcon } from '@phosphor-icons/react/dist/csr/FileText';
import { PencilSimpleIcon } from '@phosphor-icons/react/dist/csr/PencilSimple';
import { WarningIcon } from '@phosphor-icons/react/dist/csr/Warning';
import { WrenchIcon } from '@phosphor-icons/react/dist/csr/Wrench';

import dayjs from 'dayjs';
import 'dayjs/locale/es';
import updateLocale from 'dayjs/plugin/updateLocale';
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter';
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore';
import localizedFormat from 'dayjs/plugin/localizedFormat';

import { notify } from '../../../shared/ui';
import { TripExpandedDetails } from './TripExpandedDetails';
import { StatusIndicator } from './TripStatusIndicator';
import { Insignia } from '../../../shared/ui/controles/insignia';
import { Boton } from '../../../shared/ui/controles/boton';
import { Menu, MenuContenido, MenuDisparador, MenuOpcion } from '../../../shared/ui/controles/menu';
import { Td, Tr } from '../../../shared/ui/controles/tabla';
import { Tooltip } from '../../../shared/ui/controles/tooltip';
import { cn } from '../../../shared/ui/clases';

dayjs.extend(updateLocale);
dayjs.extend(isSameOrAfter);
dayjs.extend(isSameOrBefore);
dayjs.extend(localizedFormat);
dayjs.locale('es');

const FichaTooltip = ({ titulo, datos }) => (
  <div className="py-0.5">
    <p className="mb-1 font-semibold">{titulo}</p>
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
      {datos.map(([nombre, valor]) => (
        <div key={nombre} className="contents">
          <dt className="text-[#aeb8ca]">{nombre}</dt>
          <dd className="tabular-nums">{valor || 'N/A'}</dd>
        </div>
      ))}
    </dl>
  </div>
);

const CON_FICHA = 'w-fit whitespace-nowrap cursor-help underline decoration-line-strong decoration-dotted underline-offset-4';

/**
 * Un viaje en la tabla del administrador, con sus acciones y el detalle de etapas.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.trip El viaje.
 * @param {boolean} props.isCompletedTab Si está en la pestaña de completados.
 * @param {Function} props.onEdit Edita el viaje.
 * @param {Function} props.onFinalize Finaliza el viaje.
 * @param {Function} props.onAlmostOver Lo pasa a Almost Over.
 * @param {Function} props.onReactivate Reactiva el viaje.
 * @param {Function} props.onSpecialEdit Abre la edición sin restricciones.
 * @param {boolean} props.isAdmin Si la persona es administradora.
 * @param {boolean} props.canSpecialEdit Si puede editar sin restricciones.
 * @param {boolean} props.canManageInvoice Si puede manejar invoices.
 * @param {Function} props.getDocumentUrl Da la dirección de un documento.
 * @param {boolean} [props.showDocsColumn] Si se muestra la columna de documentos.
 * @param {boolean} [props.isDespachoTab] Si está en la pestaña de despacho.
 * @param {number} [props.documentosFaltantes] Cuántos documentos faltan.
 * @param {Array} [props.documentosFaltantesLista] Cuáles faltan.
 * @param {Function} props.onSalida Marca la salida.
 * @param {number} props.colSpanOverride Columnas que ocupa el detalle.
 * @param {boolean} [props.isUpcomingTab] Si está en la pestaña de próximos.
 * @param {boolean} [props.isEnRutaTab] Si está en la pestaña de en ruta.
 * @param {Function} props.onDelete Elimina el viaje.
 * @param {Function} props.onSummary Abre el resumen.
 * @param {Function} props.onHistorial Abre el historial de cambios.
 * @param {Function} props.onOpenRoadRepair Abre una reparación en ruta.
 * @param {Function} props.onOpenInspection Abre una inspección.
 * @returns {object} El componente renderizado.
 */
export const TripRow = ({
  trip, isCompletedTab, onEdit, onFinalize, onAlmostOver, onReactivate, onSpecialEdit, isAdmin, canSpecialEdit, canManageInvoice, getDocumentUrl,
  showDocsColumn = false, isDespachoTab = false, documentosFaltantes = 0, documentosFaltantesLista = [],
  onSalida, colSpanOverride, isUpcomingTab = false, isEnRutaTab = false, onDelete, onSummary, onHistorial,
  onOpenRoadRepair, onOpenInspection,
}) => {

  const [open, setOpen] = useState(false);

  let departureDateToShow = '-';
  let departureDateTitle = 'Fecha de salida no disponible';

  if (Array.isArray(trip.etapas) && trip.etapas.length > 0) {
      const primeraEtapa = trip.etapas[0];
      if (primeraEtapa.date_of_departure) {
          departureDateToShow = dayjs(primeraEtapa.date_of_departure).format("DD/MM/YY");
          departureDateTitle = `Fecha de Salida (1ª Etapa): ${departureDateToShow}`;
      } else if (primeraEtapa.loading_date) {
          departureDateToShow = dayjs(primeraEtapa.loading_date).format("DD/MM/YY");
          departureDateTitle = `Fecha de Salida (Histórico): ${departureDateToShow}`;
      } else if (primeraEtapa.creation_date) {
          departureDateToShow = dayjs(primeraEtapa.creation_date).format("DD/MM/YY");
          departureDateTitle = `Fecha de Creación: ${departureDateToShow}`;
      }
  }

  const returnDateForDisplay = trip.return_date ? dayjs(trip.return_date).format('dddd D, YYYY') : '- ';
  const returnDateTitle = trip.return_date ? `Fecha de Regreso: ${dayjs(trip.return_date).format('dddd D [de] MMMM [de] YYYY')}` : 'Fecha de regreso no asignada';

  const fichaConductor = isEnRutaTab && (
    <div className="flex flex-col gap-2">
      <FichaTooltip
        titulo="Detalles del conductor"
        datos={[['Nombre', trip.driver_nombre], ['Tel. MEX', trip.driver_phone_mex], ['Tel. USA', trip.driver_phone_usa]]}
      />
      {trip.driver_second_nombre && (
        <FichaTooltip
          titulo="Segundo conductor"
          datos={[['Nombre', trip.driver_second_nombre], ['Tel. MEX', trip.driver_second_phone_mex], ['Tel. USA', trip.driver_second_phone_usa]]}
        />
      )}
    </div>
  );

  const fichaCamion = isEnRutaTab && (
    <FichaTooltip
      titulo="Detalles del camión"
      datos={[['Unidad', trip.truck_unidad], ['VIN', trip.truck_vin], ['Placas (MEX)', trip.truck_placa_mex], ['Placas (USA)', trip.truck_placa_eua]]}
    />
  );

  const fichaCaja = (
    <div className="flex flex-col gap-2">
      {trip.caja_id && (
        <FichaTooltip
          titulo="Detalles del tráiler"
          datos={[['Tipo', 'Interno'], ['Número de caja', trip.caja_no_caja], ['Placas', trip.caja_placa], ['ID Interno', trip.caja_id]]}
        />
      )}
      {trip.caja_externa_id && (
        <FichaTooltip
          titulo="Detalles del tráiler"
          datos={[['Tipo', 'Externo'], ['Número de caja', trip.caja_externa_no_caja], ['Placas', trip.caja_externa_placas]]}
        />
      )}
      {!trip.caja_id && !trip.caja_externa_id && 'No hay detalles adicionales.'}
    </div>
  );

  const handleCopyToClipboard = () => {
      const textToCopy = `
=== DETALLES DEL VIAJE ===
Trip Number: ${trip.trip_number || 'N/A'}
Status: ${trip.status || 'N/A'}

[ CONDUCTOR ]
Nombre: ${trip.driver_nombre || 'N/A'}
Teléfono MEX: ${trip.driver_phone_mex || 'N/A'}
Teléfono USA: ${trip.driver_phone_usa || 'N/A'}
${trip.driver_second_nombre ? `\n[ SEGUNDO CONDUCTOR ]\nNombre: ${trip.driver_second_nombre}\nTeléfono MEX: ${trip.driver_second_phone_mex || 'N/A'}\nTeléfono USA: ${trip.driver_second_phone_usa || 'N/A'}` : ''}

[ CAMIÓN ]
Unidad: ${trip.truck_unidad || 'N/A'}
Placas MEX: ${trip.truck_placa_mex || 'N/A'}
Placas USA: ${trip.truck_placa_eua || 'N/A'}
VIN: ${trip.truck_vin || 'N/A'}

[ REMOLQUE / TRAILER ]
${trip.caja_id ? `Tipo: Interno\nNúmero de Caja: ${trip.caja_no_caja || 'N/A'}\nPlacas: ${trip.caja_placa || 'N/A'}` : ''}
${trip.caja_externa_id ? `Tipo: Externo\nNúmero de Caja: ${trip.caja_externa_no_caja || 'N/A'}\nPlacas: ${trip.caja_externa_placas || 'N/A'}` : ''}
${(!trip.caja_id && !trip.caja_externa_id) ? 'Sin tráiler asignado' : ''}
      `.trim();

      navigator.clipboard.writeText(textToCopy).then(() => {
          notify.discreto('Información copiada al portapapeles');
      }).catch(err => {
          console.error('Error copiando al portapapeles:', err);
      });
  };

  const canShowEditButton = !!onEdit && !isCompletedTab && !isDespachoTab;
  const showViewButtonCompleted = !!onEdit && isCompletedTab;
  const canSalida = isDespachoTab && documentosFaltantes === 0;
  const collapseColSpan = typeof colSpanOverride === 'number' ? colSpanOverride : 11;
  const idDetalle = `etapas-${trip.trip_id}`;
  const verMenuAdmin = isAdmin && (isCompletedTab || isEnRutaTab);

  return (
    <>
      <Tr data-activa={open}>
        <Td className="w-10 pr-0 pl-2">
          <Boton
            variant="discreto" size="icono-sm"
            aria-expanded={open} aria-controls={idDetalle}
            aria-label={open ? 'Ocultar etapas' : 'Ver etapas'}
            onClick={() => setOpen(!open)}
          >
            <CaretRightIcon className={cn('transition-transform duration-200 ease-salida', open && 'rotate-90')} />
          </Boton>
        </Td>

        <Td>
          <div className="flex items-center gap-2 font-semibold whitespace-nowrap text-fg">
            {trip.trip_number}
            {trip.etapas?.[0]?.stageType === 'emptyMileage' && (
              <Tooltip texto="Inicia vacío"><Insignia className="h-5 px-1.5 text-2xs">In. V.</Insignia></Tooltip>
            )}
          </div>
        </Td>

        <Td>
          <Tooltip texto={fichaConductor}>
            <div className={cn('flex flex-col gap-0.5 whitespace-nowrap', isEnRutaTab && CON_FICHA)}>
              <span>{trip.driver_nombre || (trip.driver_id ? `ID: ${trip.driver_id}` : '-')}</span>
              {trip.driver_second_nombre && <span>{trip.driver_second_nombre}</span>}
            </div>
          </Tooltip>
        </Td>

        <Td>
          <Tooltip texto={fichaCamion}>
            <span className={cn(isEnRutaTab && CON_FICHA)}>{trip.truck_unidad || trip.truck_id || '-'}</span>
          </Tooltip>
        </Td>

        <Td>
          <Tooltip texto={fichaCaja}>
            <span className={CON_FICHA}>
              {trip.caja_no_caja || trip.caja_id || trip.caja_externa_no_caja || trip.caja_externa_id || 'N/A'}
            </span>
          </Tooltip>
        </Td>

        {!showDocsColumn && <Td className="whitespace-nowrap" title={departureDateTitle}>{departureDateToShow}</Td>}

        <Td><StatusIndicator status={trip.status} /></Td>

        {!showDocsColumn && <Td className="whitespace-nowrap" title={returnDateTitle}>{returnDateForDisplay}</Td>}

        {showDocsColumn && (
          <Td>
            {documentosFaltantes > 0 ? (
              <Tooltip texto={documentosFaltantesLista.join(', ')}>
                <span className="inline-flex cursor-help items-center gap-1.5 font-semibold text-(--estatus-cancelled-texto)">
                  <WarningIcon weight="fill" className="size-4" />{documentosFaltantes}
                </span>
              </Tooltip>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-semibold text-(--estatus-completed-texto)">
                <CheckCircleIcon className="size-4" />0
              </span>
            )}
          </Td>
        )}

        {isEnRutaTab && (
          <Td className="text-center">
            <Tooltip texto="Copiar información de ruta">
              <Boton variant="discreto" size="icono-sm" aria-label="Copiar información de ruta" onClick={handleCopyToClipboard}><CopyIcon /></Boton>
            </Tooltip>
          </Td>
        )}

        <Td>
          <div className="flex items-center justify-end gap-1.5">
            {showViewButtonCompleted && <Boton size="sm" variant="contorno" onClick={() => onEdit(trip.trip_id)}>Ver</Boton>}
            {canShowEditButton && <Boton size="sm" variant="contorno" onClick={() => onEdit(trip.trip_id)}>Editar</Boton>}
            {isUpcomingTab && <Boton size="sm" variant="peligro" onClick={() => onDelete(trip.trip_id, trip.trip_number)}>Eliminar</Boton>}
            {isDespachoTab && (
              <Tooltip texto={canSalida ? 'Listo para salida' : `No puedes dar salida: faltan ${documentosFaltantes} documento(s)`}>
                <span>
                  <Boton size="sm" disabled={!canSalida} onClick={() => onSalida && onSalida(trip.trip_id, trip.trip_number)}>SALIDA</Boton>
                </span>
              </Tooltip>
            )}

            <Menu>
              <MenuDisparador>
                <Boton variant="discreto" size="icono-sm" aria-label={`Más acciones del viaje ${trip.trip_number}`}><DotsThreeVerticalIcon weight="bold" /></Boton>
              </MenuDisparador>
              <MenuContenido>
                <MenuOpcion icono={WrenchIcon} onSelect={() => onOpenRoadRepair && onOpenRoadRepair(trip)}>Reparación en ruta</MenuOpcion>
                <MenuOpcion icono={ClipboardTextIcon} onSelect={() => onOpenInspection && onOpenInspection(trip)}>Inspección operativa</MenuOpcion>
                {onHistorial && <MenuOpcion icono={ClockCounterClockwiseIcon} onSelect={() => onHistorial(trip)}>Historial</MenuOpcion>}
              </MenuContenido>
            </Menu>
          </div>
        </Td>

        {verMenuAdmin && (
          <Td className="text-center">
            <Menu>
              <MenuDisparador>
                <Boton variant="discreto" size="icono-sm" aria-label={`Acciones de administrador del viaje ${trip.trip_number}`}><DotsThreeVerticalIcon weight="bold" /></Boton>
              </MenuDisparador>
              <MenuContenido>
                <MenuOpcion icono={ArrowCounterClockwiseIcon} onSelect={() => onReactivate(trip.trip_id, trip.trip_number)}>Reactivar</MenuOpcion>
                {canSpecialEdit && (
                  <MenuOpcion icono={PencilSimpleIcon} onSelect={() => onSpecialEdit && onSpecialEdit(trip.trip_id, trip.trip_number)}>Editar</MenuOpcion>
                )}
                {isCompletedTab && canManageInvoice && (
                  <MenuOpcion icono={FileTextIcon} onSelect={() => onSummary && onSummary(trip.trip_id)}>Resumen</MenuOpcion>
                )}
              </MenuContenido>
            </Menu>
          </Td>
        )}
      </Tr>
      {open && (
        <tr id={idDetalle}>
          <td colSpan={collapseColSpan} className="border-b border-line bg-surface-2">
            <TripExpandedDetails
              trip={trip}
              isUpcomingTab={isUpcomingTab}
              isDespachoTab={isDespachoTab}
              onAlmostOver={onAlmostOver}
              onFinalize={onFinalize}
              getDocumentUrl={getDocumentUrl}
            />
          </td>
        </tr>
      )}
    </>
  );
};
