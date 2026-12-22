import { Stack } from '@/components/ui/piezas';
import { STATUS_OPTIONS } from '../constants/finances';

const money = (v) =>
  new Intl.NumberFormat('en-US', { 
    style: 'currency', 
    currency: 'USD', 
    minimumFractionDigits: 2, 
    currencyDisplay: 'symbol' 
  }).format(Number(v || 0));


const SummaryCard = ({ title, data, color, label }) => (
    <section className="min-w-[220px] flex-1 rounded-lg border border-line bg-surface p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-fg-2">
            <span className="size-2.5 rounded-full" style={{ backgroundColor: color }} />
            {title}
        </h3>
        <p className="mt-3 flex items-baseline justify-between gap-4 text-fg">
            <span className="text-2xl font-semibold">{data.count || 0}</span>
            <span className="text-lg font-semibold">{money(data.totalAmount)}</span>
        </p>
        <p className="mt-1 text-xs text-fg-subtle">{label}</p>
    </section>
);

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
                title="Pendientes de Cobrar" 
                data={globalCounts[0]} 
                color={redMeta.color} 
                label="Monto total pendiente (Alta Prioridad)"
            />
            <SummaryCard 
                title="Pendientes de Pago" 
                data={globalCounts[1]} 
                color={orangeMeta.color} 
                label="En proceso de pago/transferencia"
            />
            <SummaryCard 
                title="Pendientes RTS" 
                data={globalCounts[2]} 
                color={yellowMeta.color} 
                label="Documentación o proceso pendiente"
            />
        </Stack>
    );
};