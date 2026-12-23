import { money } from '../../../entities/finance';
import { cn } from '../../../shared/ui/clases';

/**
 * Un renglón del resumen: el concepto y su importe.
 *
 * @param {object} props Propiedades del componente.
 * @param {string} props.etiqueta El concepto.
 * @param {string} props.valor El importe, ya con formato.
 * @param {string} [props.className] Clases para el importe.
 * @returns {object} El renglón.
 */
const Renglon = ({ etiqueta, valor, className }) => (
  <div className="flex items-baseline justify-between gap-4 text-sm">
    <dt className="text-fg-muted">{etiqueta}</dt>
    <dd className={cn('font-medium whitespace-nowrap text-fg tabular-nums', className)}>{valor}</dd>
  </div>
);

/**
 * Resumen del total a pagar.
 *
 * @param {object} props Propiedades del componente.
 * @param {number} props.totalMillasAjustadas Millas después de los ajustes.
 * @param {number} props.customRate Tarifa por milla.
 * @param {(Array|number)} props.gastos Los gastos.
 * @param {number} props.totalAvances Suma de anticipos.
 * @param {number} props.totalPagar Total a pagar.
 * @returns {object} El componente renderizado.
 */
const TicketSummary = ({ totalMillasAjustadas, customRate, gastos, totalAvances, totalPagar }) => (
  <section aria-label="Total a pagar" className="rounded-lg border border-line-strong bg-surface-2 p-5">
    <dl className="m-0 flex flex-col gap-2.5">
      <Renglon etiqueta="Millas ajustadas" valor={`${totalMillasAjustadas.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} mi`} />
      <Renglon etiqueta={`Subtotal (${money(customRate)} por milla)`} valor={money(Number(customRate) * totalMillasAjustadas)} />
      <Renglon etiqueta="Otros gastos" valor={money(gastos)} />
      <Renglon etiqueta="Total anticipos" valor={`−${money(totalAvances)}`} className={totalAvances > 0 ? 'text-(--red-700)' : undefined} />
      <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-line-strong pt-4">
        <dt className="text-base font-semibold text-fg">Total a pagar</dt>
        <dd className="text-2xl font-semibold tracking-[-0.015em] whitespace-nowrap text-fg tabular-nums">{money(Number.isNaN(totalPagar) ? 0 : totalPagar)}</dd>
      </div>
    </dl>
  </section>
);

export default TicketSummary;
