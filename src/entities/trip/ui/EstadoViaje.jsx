import { Estado } from '../../../shared/ui/Estado';

const FORMA_DE_VIAJE = {
  'In Coming': { forma: 'espera', tono: 'cian' },
  'Up Coming': { forma: 'espera', tono: 'cian' },
  'In Transit': { forma: 'mitad' },
  'Almost Over': { forma: 'casi' },
  Completed: { forma: 'listo' },
  Cancelled: { forma: 'cancelado' },
};

/**
 * El estatus de un viaje: el círculo se llena conforme avanza.
 *
 * @param {object} props Propiedades del componente.
 * @param {string} [props.estatus] El estatus.
 * @param {string} [props.vacio] Qué decir si no hay estatus.
 * @returns {object} El estatus.
 */
export const EstadoViaje = ({ estatus, vacio = 'Desconocido', ...props }) => (
  <Estado {...(FORMA_DE_VIAJE[estatus] ?? { forma: 'espera' })} {...props}>{estatus || vacio}</Estado>
);
