import { Box } from '@/components/ui/piezas';
import { ESCALA_RADAR, formatoCalificacion, puntosRadar, verticeRadar } from '../../utils/encuestas';

const TAMANO = 340;
const CENTRO = TAMANO / 2;
const RADIO = 108;
const NIVELES = Array.from({ length: ESCALA_RADAR.max - ESCALA_RADAR.min + 1 }, (_, i) => ESCALA_RADAR.min + i);

const anclaTexto = (x) => {
  if (Math.abs(x - CENTRO) < 4) return 'middle';
  return x > CENTRO ? 'start' : 'end';
};

const RadarCalificacion = ({ ejes = [], seleccionado = null, onSeleccionar }) => {
  if (ejes.length < 3) return null;

  const puntos = puntosRadar(ejes, RADIO, CENTRO);
  const poligono = puntos.map(p => `${p.x},${p.y}`).join(' ');
  const anillo = (nivel) => ejes
    .map((_, i) => verticeRadar(i, ejes.length, ((nivel - ESCALA_RADAR.min) / (ESCALA_RADAR.max - ESCALA_RADAR.min)) * RADIO, CENTRO))
    .map(p => `${p.x},${p.y}`).join(' ');

  return (
    <Box sx={{ width: '100%', maxWidth: TAMANO, mx: 'auto' }}>
      <svg viewBox={`0 0 ${TAMANO} ${TAMANO}`} width="100%" role="img" aria-label="Calificación por categoría">
        {NIVELES.filter(n => n > ESCALA_RADAR.min).map(nivel => (
          <polygon key={nivel} points={anillo(nivel)} fill={nivel === ESCALA_RADAR.max ? 'var(--fg-faint)' : 'none'} stroke="var(--fg-faint)" strokeWidth={1} />
        ))}
        {ejes.map((eje, i) => {
          const punta = verticeRadar(i, ejes.length, RADIO, CENTRO);
          return <line key={eje.categoria_id} x1={CENTRO} y1={CENTRO} x2={punta.x} y2={punta.y} stroke="var(--fg-faint)" strokeWidth={1} />;
        })}
        {NIVELES.filter(n => n > ESCALA_RADAR.min).map(nivel => {
          const p = verticeRadar(0, ejes.length, ((nivel - ESCALA_RADAR.min) / (ESCALA_RADAR.max - ESCALA_RADAR.min)) * RADIO, CENTRO);
          return <text key={nivel} x={p.x + 4} y={p.y + 3} fontSize={9} fill="var(--fg-subtle)">{nivel}</text>;
        })}

        <polygon points={poligono} fill="rgba(15,23,42,0.12)" stroke="var(--fg)" strokeWidth={2} strokeLinejoin="round" />

        {puntos.map((p, i) => {
          const activo = seleccionado === p.categoria_id;
          const etiqueta = verticeRadar(i, ejes.length, RADIO + 22, CENTRO);
          return (
            <g key={p.categoria_id} onClick={() => onSeleccionar?.(activo ? null : p.categoria_id)} style={{ cursor: 'pointer' }}>
              <circle cx={p.x} cy={p.y} r={16} fill="transparent" />
              <circle cx={p.x} cy={p.y} r={activo ? 7 : 5} fill={activo ? 'var(--blue-600)' : 'var(--fg)'} stroke="#fff" strokeWidth={2} />
              <text x={etiqueta.x} y={etiqueta.y - 4} textAnchor={anclaTexto(etiqueta.x)} fontSize={11} fontWeight={600} fill={activo ? 'var(--blue-600)' : 'var(--fg-2)'}>
                {p.categoria}
              </text>
              <text x={etiqueta.x} y={etiqueta.y + 10} textAnchor={anclaTexto(etiqueta.x)} fontSize={11} fill={activo ? 'var(--blue-600)' : 'var(--fg-subtle)'}>
                {formatoCalificacion(p.promedio)}
              </text>
            </g>
          );
        })}
      </svg>
    </Box>
  );
};

export default RadarCalificacion;
