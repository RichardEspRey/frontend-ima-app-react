import { Stack } from '../../../shared/ui/piezas';
import { STATUS_OPTIONS } from '../../../entities/finance';
import { Estado } from '../../../shared/ui/Estado';

const money = (v) =>
  new Intl.NumberFormat('en-US', { 
    style: 'currency', 
    currency: 'USD', 
    minimumFractionDigits: 2, 
    currencyDisplay: 'symbol' 
  }).format(Number(v || 0));


const SummaryCard = ({ title, data, meta, label }) => (
    <section className="min-w-[220px] flex-1 rounded-lg border border-line bg-surface p-4">
        <h3 className="text-sm">
            <Estado forma={meta.forma} tono={meta.tono} className="font-semibold">{title}</Estado>
        </h3>
        <p className="mt-3 flex items-baseline justify-between gap-4 text-fg">
            <span className="text-2xl font-semibold">{data.count || 0}</span>
            <span className="text-lg font-semibold">{money(data.totalAmount)}</span>
        </p>
        <p className="mt-1 text-xs text-fg-subtle">{label}</p>
    </section>
);

/**
 * Tarjetas con cuántas etapas hay en cada estatus de cobro.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.globalCounts Cuántas etapas hay por estatus.
 * @returns {object} El componente renderizado.
 */
export const AlertSummaryCards = ({ globalCounts }) => {
    const redMeta = STATUS_OPTIONS.find(o => o.value === 0);
    const orangeMeta = STATUS_OPTIONS.find(o => o.value === 1);
    const yellowMeta = STATUS_OPTIONS.find(o => o.value === 2);

    return (
        <Stack 
            direction={{ xs: 'column', md: 'row' }} 
            spacing={2} 
            
        >
            <SummaryCard 
                title="Pendientes de cobrar" 
                data={globalCounts[0]} 
                meta={redMeta} 
                label="Monto total pendiente"
            />
            <SummaryCard 
                title="Pendientes de pago" 
                data={globalCounts[1]} 
                meta={orangeMeta} 
                label="En proceso de pago/transferencia"
            />
            <SummaryCard 
                title="Pendientes RTS" 
                data={globalCounts[2]} 
                meta={yellowMeta} 
                label="Documentación o proceso pendiente"
            />
        </Stack>
    );
};