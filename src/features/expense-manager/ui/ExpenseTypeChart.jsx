import { useMemo } from 'react';
import { montoTotalEnMonedaDelPais, repartirPorTipo } from '../../../entities/expense';
import { Box, Typography, Stack } from '../../../shared/ui/piezas';
import { BarChart } from '../../../shared/ui/piezas';
import { COLOR } from '../../../shared/ui/tokens';
import { BloqueEsqueleto } from '../../../shared/ui';

const MONTH_LABELS_ES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

const PALETTE = [
  COLOR.INFO, COLOR.EXITO, COLOR.AVISO, COLOR.PELIGRO, 'var(--violet-600)', 'var(--cyan-600)',
  'var(--pink-600)', 'var(--lime-600)', 'var(--orange-600)', 'var(--indigo-600)', 'var(--emerald-600)', COLOR.PELIGRO,
];

const money = (currency) => (v) =>
  new Intl.NumberFormat(currency === 'MXN' ? 'es-MX' : 'en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(Number(v || 0));

const getRollingMonths = () => {
  const now = new Date();
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (11 - i), 1);
    return { year: d.getFullYear(), month: d.getMonth() + 1 };
  });
};

/**
 * Gráfica del gasto repartido por tipo.
 *
 * @param {object} props Propiedades del componente.
 * @param {(Array|number)} props.gastos Los gastos.
 * @param {string} props.country País que se muestra.
 * @param {boolean} props.loading Si está cargando.
 * @returns {object} El componente renderizado.
 */
export const ExpenseTypeChart = ({ gastos, country, loading }) => {
  const currency = country === 'MX' ? 'MXN' : 'USD';
  const formatMoney = money(currency);

  const months = useMemo(() => getRollingMonths(), []);
  const rangeLabel = `${MONTH_LABELS_ES[months[0].month - 1]} ${months[0].year} – ${MONTH_LABELS_ES[months[11].month - 1]} ${months[11].year}`;

  const { dataset, series } = useMemo(() => {
    const gastosDelPais = gastos.filter(g => g.pais === country);

    const indexByKey = {};
    months.forEach(({ year, month }, i) => { indexByKey[`${year}-${month}`] = i; });

    const aportes = [];
    gastosDelPais.forEach(g => {
      const [y, m] = String(g.fecha_gasto || '').split('-').map(Number);
      const idx = indexByKey[`${y}-${m}`];
      if (idx === undefined) return;
      aportes.push({ idx, porTipo: repartirPorTipo(g, montoTotalEnMonedaDelPais(g)) });
    });

    const types = new Set();
    aportes.forEach(({ porTipo }) => Object.keys(porTipo).forEach(t => types.add(t)));

    const buckets = months.map(({ year, month }) => {
      const row = { label: `${MONTH_LABELS_ES[month - 1]} ${String(year).slice(2)}` };
      types.forEach(t => { row[t] = 0; });
      return row;
    });

    aportes.forEach(({ idx, porTipo }) => {
      Object.entries(porTipo).forEach(([t, monto]) => { buckets[idx][t] += monto; });
    });

    const totalByType = {};
    types.forEach(t => { totalByType[t] = buckets.reduce((sum, row) => sum + row[t], 0); });
    const typeList = Array.from(types).sort((a, b) => totalByType[b] - totalByType[a]);

    const seriesArr = typeList.map((t, i) => ({
      dataKey: t,
      label: t,
      stack: 'total',
      stackOrder: 'descending',
      color: PALETTE[i % PALETTE.length],
      valueFormatter: (v) => (v ? formatMoney(v) : null),
    }));

    return { dataset: buckets, series: seriesArr };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gastos, country, currency, months]);

  const hasData = series.length > 0 && dataset.some(row => series.some(s => row[s.dataKey] > 0));

  if (loading) {
    return <BloqueEsqueleto alto={340} conTitulo={false} />;
  }

  if (!hasData) {
    return (
      <Stack alignItems="center" justifyContent="center" height={340} spacing={1}>
        <Typography color="text.secondary">
          No hay gastos registrados para {country === 'MX' ? 'México' : 'Estados Unidos'} entre {rangeLabel}.
        </Typography>
      </Stack>
    );
  }

  return (
    <Box sx={{ width: '100%' }}>
      <BarChart
        dataset={dataset}
        xAxis={[{ dataKey: 'label', scaleType: 'band' }]}
        yAxis={[{ valueFormatter: formatMoney, width: 95 }]}
        series={series}
        height={380}
        margin={{ top: 20, right: 20, bottom: 30, left: 10 }}
        borderRadius={4}
        slotProps={{
          legend: { hidden: false, direction: 'row', position: { vertical: 'top', horizontal: 'right' } },
          tooltip: { trigger: 'axis' },
        }}
      />
    </Box>
  );
};

export default ExpenseTypeChart;
