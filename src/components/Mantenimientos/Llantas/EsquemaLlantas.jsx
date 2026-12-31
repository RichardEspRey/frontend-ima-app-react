import { Fragment } from 'react';
import { Box, Checkbox, Stack, Tooltip, Typography } from '@/components/ui/piezas';
import { contar } from '../../../utils/plural';
import {
  ESQUEMAS, UMBRAL_MILLAS, diasDeUso, estadoLlanta, formatoFecha, formatoMillas,
} from '../../../utils/llantas';

const CHASIS_W = 210;
const TARJETA_W = 116;
const FILA_H = 118;
const ANCHO_MINIMO = CHASIS_W + TARJETA_W * 4 + 80;

const COLORES = {
  ok: { llanta: 'var(--fg-2)', borde: 'var(--line)', texto: 'var(--green-700)' },
  alerta: { llanta: 'var(--amber-700)', borde: 'var(--amber-200)', texto: 'var(--amber-700)' },
  critico: { llanta: 'var(--red-700)', borde: 'var(--red-200)', texto: 'var(--red-700)' },
  'sin-dato': { llanta: 'var(--fg-subtle)', borde: 'var(--line)', texto: 'var(--fg-subtle)' },
};

const FORMA_SX = {
  cabina: { borderRadius: '36px 36px 10px 10px' },
  trasera: { borderRadius: '10px' },
  caja: { borderRadius: '8px' },
};

const NUMERO_SX = { fontVariantNumeric: 'tabular-nums' };

const Llanta = ({ posicion, datos, modoCambio, marcada, onAlternar }) => (
  <Stack
    component={modoCambio ? 'label' : 'div'}
    alignItems="center"
    spacing={0.25}
    sx={{ width: 30, cursor: modoCambio ? 'pointer' : 'default' }}
  >
    <Box sx={{ height: 28, display: 'flex', alignItems: 'center' }}>
      {modoCambio && (
        <Checkbox checked={marcada} onChange={() => onAlternar(posicion)} inputProps={{ 'aria-label': `Llanta L${posicion}` }} />
      )}
    </Box>
    <Tooltip title={`L${posicion} · ${formatoMillas(datos?.millas)} · ${formatoFecha(datos?.fecha)}`}>
      <Box
        sx={{
          width: 26, height: 66, borderRadius: '5px', bgcolor: COLORES[estadoLlanta(datos)].llanta,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: 'var(--surface)', fontSize: '0.75rem', fontWeight: 600,
          outline: marcada ? '3px solid var(--accion)' : 'none', outlineOffset: '2px',
        }}
      >
        {posicion}
      </Box>
    </Tooltip>
  </Stack>
);

const TarjetaLlanta = ({ posicion, datos, marcada }) => {
  const color = COLORES[estadoLlanta(datos)];
  const dias = diasDeUso(datos?.fecha);
  return (
    <Box
      sx={{
        width: TARJETA_W, p: 1, bgcolor: 'var(--surface)', borderRadius: '8px',
        border: `1px solid ${marcada ? 'var(--accion)' : color.borde}`,
      }}
    >
      <Typography sx={{ fontWeight: 600, fontSize: '0.8125rem', color: 'var(--fg)' }}>L{posicion}</Typography>
      <Typography sx={{ ...NUMERO_SX, fontSize: '0.8125rem', fontWeight: 600, color: color.texto }}>{formatoMillas(datos?.millas)}</Typography>
      <Typography sx={{ ...NUMERO_SX, fontSize: '0.75rem', color: 'var(--fg-muted)' }}>{formatoFecha(datos?.fecha)}</Typography>
      <Typography sx={{ ...NUMERO_SX, fontSize: '0.75rem', color: 'var(--fg-subtle)' }}>{dias === null ? 'Sin registro' : `${contar(dias, 'día')} de uso`}</Typography>
      {datos?.marca && <Typography noWrap title={datos.marca} sx={{ fontSize: '0.75rem', color: 'var(--fg-subtle)' }}>{datos.marca}</Typography>}
    </Box>
  );
};

const Segmento = ({ segmento, llantas, modoCambio, seleccion, onAlternar }) => {
  const relleno = segmento.relleno ?? 0;
  const alturas = [...(relleno ? [`${relleno}px`] : []), ...segmento.ejes.map(() => `${FILA_H}px`)];
  const de = (p) => ({ posicion: p, datos: llantas?.[p], marcada: seleccion.includes(p) });
  const tarjetas = (posiciones) => posiciones.map((p) => <TarjetaLlanta key={p} {...de(p)} />);
  const ruedas = (posiciones) => (
    <Stack direction="row" spacing={0.5} sx={{ position: 'relative' }}>
      {posiciones.map((p) => <Llanta key={p} {...de(p)} modoCambio={modoCambio} onAlternar={onAlternar} />)}
    </Stack>
  );

  return (
    <Box sx={{ display: 'grid', columnGap: 2, gridTemplateColumns: `1fr ${CHASIS_W}px 1fr`, gridTemplateRows: alturas.join(' ') }}>
      <Box sx={{ gridColumn: 2, gridRow: `1 / span ${alturas.length}`, bgcolor: 'var(--surface-3)', border: '1px solid var(--line-strong)', ...FORMA_SX[segmento.forma] }} />
      {segmento.ejes.map((eje, i) => {
        const fila = i + (relleno ? 2 : 1);
        return (
          <Fragment key={eje.nombre}>
            <Stack direction="row" spacing={1} justifyContent="flex-end" alignItems="center" sx={{ gridColumn: 1, gridRow: fila }}>
              {tarjetas(eje.izq)}
            </Stack>
            <Box sx={{ gridColumn: 2, gridRow: fila, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 1 }}>
              <Box sx={{ position: 'absolute', left: 24, right: 24, top: '50%', mt: '14px', height: 4, bgcolor: 'var(--fg-faint)', borderRadius: '2px' }} />
              {ruedas(eje.izq)}
              <Typography sx={{ position: 'relative', fontSize: '0.75rem', fontWeight: 600, color: 'var(--fg-subtle)', mt: '-24px' }}>{eje.nombre}</Typography>
              {ruedas(eje.der)}
            </Box>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ gridColumn: 3, gridRow: fila }}>
              {tarjetas(eje.der)}
            </Stack>
          </Fragment>
        );
      })}
    </Box>
  );
};

const LEYENDA = [
  ['ok', `Menos de ${formatoMillas(UMBRAL_MILLAS.alerta)}`],
  ['alerta', `Desde ${formatoMillas(UMBRAL_MILLAS.alerta)}`],
  ['critico', `Desde ${formatoMillas(UMBRAL_MILLAS.critico)}`],
  ['sin-dato', 'Sin registro'],
];

export const EsquemaLlantas = ({ unidad, modoCambio, seleccion, onAlternar }) => (
  <Box sx={{ minWidth: ANCHO_MINIMO, pt: 2 }}>
    <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
      {['Lado del conductor', 'Frente', 'Lado del copiloto'].map((texto) => (
        <Typography key={texto} sx={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--fg-muted)' }}>{texto}</Typography>
      ))}
    </Stack>
    <Stack spacing={2.5}>
      {ESQUEMAS[unidad.tipo].segmentos.map((segmento) => (
        <Segmento key={segmento.forma} segmento={segmento} llantas={unidad.llantas} modoCambio={modoCambio} seleccion={seleccion} onAlternar={onAlternar} />
      ))}
    </Stack>
    <Stack direction="row" spacing={2} flexWrap="wrap" justifyContent="center" mt={3}>
      {LEYENDA.map(([estado, texto]) => (
        <Stack key={estado} direction="row" spacing={0.75} alignItems="center">
          <Box sx={{ width: 10, height: 18, borderRadius: '3px', bgcolor: COLORES[estado].llanta }} />
          <Typography sx={{ fontSize: '0.75rem', color: 'var(--fg-muted)' }}>{texto}</Typography>
        </Stack>
      ))}
    </Stack>
  </Box>
);
