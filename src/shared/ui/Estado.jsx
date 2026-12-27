import { cn } from './clases';

/** De qué variable del tema sale cada tono; el tema ya trae su par claro y oscuro. */
const VARIABLE = {
  verde: '--estatus-completed',
  ambar: '--estatus-in-transit',
  azul: '--estatus-almost-over',
  rojo: '--estatus-cancelled',
  cian: '--estatus-in-coming',
  gris: '--estatus-otro',
};

const ARO = { cx: 8, cy: 8, r: 6.2, fill: 'none', stroke: 'currentColor', strokeWidth: 1.6 };
const TRAZO = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' };
const VUELTA = 2 * Math.PI * 2.1;

const Aro = ({ avance }) => (
  <>
    <circle {...ARO} />
    {avance > 0 && (
      <circle
        cx="8" cy="8" r="2.1" fill="none" stroke="currentColor" strokeWidth="4.2"
        strokeDasharray={`${VUELTA * avance} ${VUELTA}`} transform="rotate(-90 8 8)"
      />
    )}
  </>
);

const Hueco = (props) => <path stroke="var(--surface)" {...TRAZO} {...props} />;

/**
 * Los dibujos. `tenue` baja el texto de lo que ya no pide atención; `fuerte` lo pinta
 * de color, y solo lo lleva el error.
 */
const FORMAS = {
  espera: { tono: 'gris', dibujo: <circle {...ARO} strokeDasharray="2.4 2.47" /> },
  abierto: { tono: 'ambar', dibujo: <Aro avance={0} /> },
  mitad: { tono: 'ambar', dibujo: <Aro avance={0.5} /> },
  casi: { tono: 'azul', dibujo: <Aro avance={0.82} /> },
  listo: {
    tono: 'verde', tenue: true,
    dibujo: <><circle cx="8" cy="8" r="7" fill="currentColor" /><Hueco d="M5 8.2l2.1 2.1L11 6.2" strokeWidth="1.7" /></>,
  },
  bien: { tono: 'gris', tenue: true, dibujo: <path d="M3.2 8.6l3 3 6.4-7" stroke="currentColor" strokeWidth="1.7" {...TRAZO} /> },
  alerta: {
    tono: 'ambar',
    dibujo: (
      <>
        <path d="M8 2.2l6.2 11H1.8z" fill="currentColor" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <Hueco d="M8 6v3.4M8 11.9v.01" strokeWidth="1.7" />
      </>
    ),
  },
  error: {
    tono: 'rojo', fuerte: true,
    dibujo: (
      <>
        <path d="M5.3 1.2h5.4l4.1 4.1v5.4l-4.1 4.1H5.3L1.2 10.7V5.3z" fill="currentColor" />
        <Hueco d="M8 4.4v4.1M8 11.4v.01" strokeWidth="1.8" />
      </>
    ),
  },
  cancelado: {
    tono: 'rojo',
    dibujo: <><circle {...ARO} /><path d="M5.8 5.8l4.4 4.4M10.2 5.8l-4.4 4.4" stroke="currentColor" strokeWidth="1.6" {...TRAZO} /></>,
  },
};

/**
 * Un estado: un dibujo pequeño y su texto. El dibujo dice cómo va; el texto no lleva
 * color, salvo en un error, para que sea lo único que salte a la vista.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.forma] `espera`, `abierto`, `mitad`, `casi`, `listo`, `bien`, `alerta`, `error` o `cancelado`.
 * @param {string} [props.tono] Cambia el color del dibujo: `verde`, `ambar`, `azul`, `rojo`, `cian` o `gris`.
 * @param {object} props.children El texto del estado.
 * @param {string} [props.className] Clases adicionales.
 * @returns {object} El estado.
 */
export const Estado = ({ forma = 'espera', tono, children, className, ...props }) => {
  const { tono: propio, tenue, fuerte, dibujo } = FORMAS[forma];
  const color = VARIABLE[tono ?? propio];
  const apagado = tenue || (forma === 'espera' && !tono);
  return (
    <span
      data-slot="estado"
      data-forma={forma}
      className={cn(
        'inline-flex max-w-full items-center gap-1.5 text-left align-middle font-medium whitespace-nowrap normal-case',
        fuerte ? 'font-semibold' : apagado ? 'text-fg-muted' : 'text-fg',
        className
      )}
      style={fuerte ? { color: `var(${color}-texto)` } : undefined}
      {...props}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0" style={{ color: `var(${color})` }}>{dibujo}</svg>
      <span className="min-w-0 truncate">{children}</span>
    </span>
  );
};

/**
 * Un dato que no es un estado: moneda, categoría, conteo. Texto normal, sin pastilla.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {boolean} [props.tenue] Si va en gris.
 * @param {string} [props.className] Clases adicionales.
 * @returns {object} El dato.
 */
export const Suelto = ({ tenue = false, className, ...props }) => (
  <span data-slot="suelto" className={cn('whitespace-nowrap tabular-nums', tenue ? 'text-fg-muted' : 'text-fg-2', className)} {...props} />
);
