const CLAVES = {
    'Completed': 'completed',
    'In Transit': 'in-transit',
    'Almost Over': 'almost-over',
    'Cancelled': 'cancelled',
    'In Coming': 'in-coming',
};

const claveDe = (status) => CLAVES[status || 'In Transit'] || 'otro';

export const getStatusColor = (status) => `var(--estatus-${claveDe(status)})`;

export const getStatusTonos = (status) => {
    const base = `--estatus-${claveDe(status)}`;
    return { punto: `var(${base})`, fondo: `var(${base}-suave)`, texto: `var(${base}-texto)` };
};

export const StatusIndicator = ({ status }) => {
    const { punto, fondo, texto } = getStatusTonos(status);
    return (
        <span
            className="inline-flex h-6 items-center gap-1.5 rounded-md px-2 text-xs font-semibold whitespace-nowrap"
            style={{ backgroundColor: fondo, color: texto }}
        >
            <span className="size-[7px] shrink-0 rounded-full" style={{ backgroundColor: punto }} />
            {status || 'In Transit'}
        </span>
    );
};
