import { Box, Typography } from "../../../shared/ui/piezas";
import { COLOR } from "../../../shared/ui/tokens";

/**
 * Medidor de combustible de una unidad.
 *
 * @param {object} props Propiedades del componente.
 * @param {number} props.percent Porcentaje de llenado.
 * @param {number} props.value Galones actuales.
 * @param {number} props.capacity Capacidad del tanque.
 * @returns {object} El componente renderizado.
 */
const FuelGauge = ({ percent, value, capacity }) => {
    let color = COLOR.EXITO; 
    if (percent < 50) color = 'var(--c-fbc02d)'; 
    if (percent < 20) color = COLOR.PELIGRO;

    const radius = 80;
    const stroke = 12;
    const arcLength = Math.PI * radius; 
    const strokeDasharray = `${arcLength} ${arcLength}`;
    const strokeDashoffset = arcLength - (percent / 100) * arcLength;

    return (
        <Box sx={{ position: 'relative', width: 200, height: 120, margin: '0 auto' }}>
            <svg width="100%" height="100%" viewBox="0 0 200 110">
                <path
                    d={`M 20,100 A 80,80 0 0 1 180,100`} 
                    fill="none"
                    stroke={COLOR.BORDE}
                    strokeWidth={stroke}
                    strokeLinecap="round"
                />
                <path
                    d={`M 20,100 A 80,80 0 0 1 180,100`}
                    fill="none"
                    stroke={color}
                    strokeWidth={stroke}
                    strokeLinecap="round"
                    strokeDasharray={strokeDasharray}
                    strokeDashoffset={strokeDashoffset}
                    style={{ transition: 'stroke-dashoffset 0.8s ease-in-out' }}
                />
                <text x="10" y="105" fontSize="12" fontWeight={650} fill="var(--fg-subtle)">E</text>
                <text x="182" y="105" fontSize="12" fontWeight={650} fill="var(--fg-subtle)">F</text>
            </svg>
            <Box sx={{ position: 'absolute', bottom: 10, left: 0, width: '100%', textAlign: 'center' }}>
                <Typography variant="h5" fontWeight={650} color="text.primary" sx={{ lineHeight: 1 }}>
                    {Math.round(percent)}%
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
                    {Math.round(value)} / {capacity} gal
                </Typography>
            </Box>
        </Box>
    );
};

export default FuelGauge;