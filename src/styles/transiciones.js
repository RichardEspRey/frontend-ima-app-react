import { keyframes } from '@mui/material';

export const CURVA_SUAVE = 'cubic-bezier(0.22, 1, 0.36, 1)';

export const DURACION_ENTRADA_MS = 420;
export const PASO_ESCALONADO_MS = 45;
export const BLOQUES_ESCALONADOS = 8;

const entrarPantalla = keyframes`
  from { opacity: 0; transform: translateY(10px); }
  to   { opacity: 1; transform: none; }
`;

const BLOQUES = '& > * > *';

export const ENTRADA_PANTALLA_SX = {
  [BLOQUES]: { animation: `${entrarPantalla} ${DURACION_ENTRADA_MS}ms ${CURVA_SUAVE} backwards` },
  ...Object.fromEntries(
    Array.from({ length: BLOQUES_ESCALONADOS }, (_, i) => [
      `& > * > *:nth-child(${i + 1})`,
      { animationDelay: `${i * PASO_ESCALONADO_MS}ms` },
    ])
  ),
  [`& > * > *:nth-child(n+${BLOQUES_ESCALONADOS + 1})`]: {
    animationDelay: `${BLOQUES_ESCALONADOS * PASO_ESCALONADO_MS}ms`,
  },
  '@media (prefers-reduced-motion: reduce)': { [BLOQUES]: { animation: 'none' } },
};
