import { TruckIcon } from '@phosphor-icons/react/dist/csr/Truck';
import { Insignia } from '../../../shared/ui/controles/insignia';
import { Comentarios } from './piezasEtapa';
import { Suelto } from '../../../shared/ui/Estado';

const Millas = ({ nombre, valor }) => (
  <div className="flex-1 rounded-md bg-surface-2 px-3 py-2.5">
    <dt className="text-xs text-fg-subtle">{nombre}</dt>
    <dd className="mt-0.5 text-lg font-semibold text-fg">
      {valor || '0'} <span className="text-xs font-medium text-fg-subtle">mi</span>
    </dd>
  </div>
);

/**
 * Una etapa de millas vacías.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.etapa La etapa.
 * @returns {object} La tarjeta.
 */
export const StageEmptyCard = ({ etapa }) => {
  const isStageOne = Number(etapa.stage_number) === 1;

  return (
    <article className="flex min-w-0 flex-col rounded-lg border border-line bg-surface">
      <header className="flex min-h-[47px] items-center justify-between gap-2 border-b border-line px-4 py-3">
        <h4 className="text-xs font-semibold text-fg-muted">Etapa {etapa.stage_number}</h4>
        <Suelto tenue className="text-xs"><TruckIcon />{isStageOne ? 'Vacío inicial' : 'Etapa vacía'}</Suelto>
      </header>
      <div className="flex flex-1 flex-col gap-4 px-4 py-3.5">
        {isStageOne && (
          <dl className="flex gap-4 text-sm">
            <div className="min-w-0 flex-1">
              <dt className="text-xs text-fg-subtle">Origen</dt>
              <dd className="font-semibold text-fg-2">{etapa.origen || etapa.origin || 'No especificado'}</dd>
            </div>
            <div className="min-w-0 flex-1">
              <dt className="text-xs text-fg-subtle">Destino</dt>
              <dd className="font-semibold text-fg-2">{etapa.destino || etapa.destination || 'No especificado'}</dd>
            </div>
          </dl>
        )}
        <dl className="flex gap-2">
          <Millas nombre="PC*Miler" valor={etapa.millas_pcmiller} />
          <Millas nombre="Prácticas" valor={etapa.millas_pcmiller_practicas} />
        </dl>
        {etapa.comments && <Comentarios texto={etapa.comments} />}
      </div>
    </article>
  );
};
