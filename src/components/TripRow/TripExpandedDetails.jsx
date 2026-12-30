import { CheckCircleIcon } from '@phosphor-icons/react/dist/csr/CheckCircle';
import { HourglassLowIcon } from '@phosphor-icons/react/dist/csr/HourglassLow';
import { Button } from '../ui/button';
import { StageEmptyCard } from './StageEmptyCard';
import { StageNormalCard } from './StageNormalCard';
import { StageUpcomingCard } from './StageUpcomingCard';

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
            <Button
              size="sm" variant="contorno" disabled={trip.status === 'Almost Over'}
              onClick={() => onAlmostOver(trip.trip_id, trip.trip_number, trip.country_code, Boolean(trip.caja_externa_id || trip.caja_externa_numero))}
            >
              <HourglassLowIcon />Marcar Almost Over
            </Button>
            <Button size="sm" variant="exito" onClick={() => onFinalize(trip.trip_id, trip.trip_number)}>
              <CheckCircleIcon />Finalizar viaje
            </Button>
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
