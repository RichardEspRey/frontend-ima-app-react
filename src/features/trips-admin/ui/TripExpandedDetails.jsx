import { CheckCircleIcon } from '@phosphor-icons/react/dist/csr/CheckCircle';
import { HourglassLowIcon } from '@phosphor-icons/react/dist/csr/HourglassLow';
import { Boton } from '../../../shared/ui/controles/boton';
import { StageEmptyCard } from './StageEmptyCard';
import { StageNormalCard } from './StageNormalCard';
import { StageUpcomingCard } from './StageUpcomingCard';

/**
 * Lo que se ve al abrir un viaje: sus etapas y las acciones para cerrarlo.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.trip El viaje.
 * @param {boolean} props.isUpcomingTab Si se está en Próximos.
 * @param {boolean} props.isDespachoTab Si se está en Despacho.
 * @param {Function} props.onAlmostOver Marca el viaje como casi finalizado.
 * @param {Function} props.onFinalize Finaliza el viaje.
 * @param {Function} props.getDocumentUrl Arma la dirección de un documento.
 * @returns {object} El detalle.
 */
export const TripExpandedDetails = ({
  trip, isUpcomingTab, isDespachoTab, onAlmostOver, onFinalize, getDocumentUrl,
}) => {
  const isCompleted = trip.status === 'Completed';
  const antesDeSalir = isUpcomingTab || isDespachoTab;
  const etapas = Array.isArray(trip.etapas) ? trip.etapas : [];

  return (
    <section aria-label={`Etapas del viaje ${trip.trip_number}`} className="sticky left-0 w-(--ancho-visible) px-4 pt-3 pb-5 lg:pl-12">
      <div className="mb-3 flex min-h-[30px] flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-fg">Detalles de etapas y logística</h3>
        {!antesDeSalir && (
          <div className="flex gap-2">
            <Boton
              size="sm" variant="contorno" disabled={trip.status === 'Almost Over'}
              onClick={() => onAlmostOver(trip)}
            >
              <HourglassLowIcon />Marcar Almost Over
            </Boton>
            <Boton size="sm" variant="exito" onClick={() => onFinalize(trip.trip_id, trip.trip_number)}>
              <CheckCircleIcon />Finalizar viaje
            </Boton>
          </div>
        )}
      </div>

      {etapas.length > 0 ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,340px),1fr))] gap-3">
          {etapas.map((etapa, i) => {
            const key = etapa.trip_stage_id || etapa.id || i;
            if (etapa.stageType === 'emptyMileage') return <StageEmptyCard key={key} etapa={etapa} />;
            if (antesDeSalir) return <StageUpcomingCard key={key} etapa={etapa} getDocumentUrl={getDocumentUrl} />;
            return <StageNormalCard key={key} etapa={etapa} getDocumentUrl={getDocumentUrl} isCompleted={isCompleted} />;
          })}
        </div>
      ) : (
        <p className="py-4 text-sm text-fg-subtle">No hay información detallada de etapas para este viaje.</p>
      )}
    </section>
  );
};
