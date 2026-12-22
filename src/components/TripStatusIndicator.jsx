const CLAVES = {
    'Completed': 'completed',
    'In Transit': 'in-transit',
    'Almost Over': 'almost-over',
    'Cancelled': 'cancelled',
    'In Coming': 'in-coming',
};

const claveDe = (status) => CLAVES[status || 'In Transit'] || 'otro';

/**
 * El color de un estatus de viaje.
 *
 * @param {string} status El estatus.
 * @returns {string} El color.
 */
export const getStatusColor = (status) => `var(--estatus-${claveDe(status)})`;

/**
 * Los tres tonos de un estatus: punto, fondo y texto.
 *
 * @param {string} status El estatus.
 * @returns {{punto: string, fondo: string, texto: string}} Los tonos.
 */
export const getStatusTonos = (status) => {
    const base = `--estatus-${claveDe(status)}`;
    return { punto: `var(${base})`, fondo: `var(${base}-suave)`, texto: `var(${base}-texto)` };
};

/**
 * El estatus de un viaje, con el color que le toca.
 *
 * @param {object} props Propiedades del componente.
 * @param {string} props.status El estatus.
 * @returns {object} El estatus.
 */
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
