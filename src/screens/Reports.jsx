import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Box, Button, CircularProgress, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  ToggleButton, ToggleButtonGroup, Typography,
} from '@/components/ui/piezas';
import {
  Assessment as AssessmentIcon, ArrowUpward as ArrowUpwardIcon, ArrowDownward as ArrowDownwardIcon,
  Refresh as RefreshIcon,
} from '../components/ui/iconos';
import { BarChart } from '@/components/ui/piezas/graficas';
import { LineChart } from '@/components/ui/piezas/graficas';
import { ChartsReferenceLine } from '@/components/ui/piezas/graficas';
import ReporteTotalModal from '../components/ReporteTotalModal.jsx';
import {
  PERIODOS_PRECIO, RANGOS_HISTORIAL, dieselPorMes, dinero, dineroCorto, finanzasPorMes, mantenimientoPorMes, mesCerrado,
  numero, preciosEnRango, promedio, suma, ultimosMeses, variacion,
} from '../utils/reportes';
import {
  DARK_BTN_SX, HEADER_CELL_SX, HEADER_ROW_SX, PAGE_OVERLINE_SX, PAGE_SHELL_SX, PAGE_TITLE_SX, SECTION_LABEL_SX,
  TABLE_CONTAINER_SX,
} from '../styles/estilosTabla';

const apiHost = import.meta.env.VITE_API_HOST;

const AZUL = 'var(--c-2a78d6)';
const NARANJA = 'var(--c-eb6834)';
const ALTO_GRAFICA = 300;

const GRAFICA_SX = {
  '& .ImaChartsAxis-line, & .ImaChartsAxis-tick': { stroke: 'var(--fg-faint)' },
  '& .ImaChartsAxis-tickLabel': { fill: 'var(--fg-subtle)', fontSize: 12 },
  '& .ImaChartsGrid-line': { stroke: 'var(--fg-faint)' },
  '& .ImaChartsLegend-label': { color: 'var(--fg-muted)', fontWeight: 600 },
};

const EJE_DINERO = [{ valueFormatter: dineroCorto, width: 56 }];

const SEGMENTADO_SX = {
  bgcolor: 'var(--surface-3)', borderRadius: '8px', p: 0.5, gap: 0.5,
  '& .ImaToggleButton-root': {
    border: 'none', borderRadius: '8px !important', px: 1.75, py: 0.5,
    textTransform: 'none', fontWeight: 600, fontSize: '0.8rem', color: 'var(--fg-subtle)',
  },
  '& .ImaToggleButton-root.Ima-selected': { bgcolor: 'var(--accion)', color: '#fff' },
  '& .ImaToggleButton-root.Ima-selected:hover': { bgcolor: 'var(--accion-hover)' },
};

const pedirGrafica = async (op, campos = {}) => {
  const fd = new FormData();
  fd.append('op', op);
  Object.entries(campos).forEach(([clave, valor]) => fd.append(clave, valor));
  const res = await fetch(`${apiHost}/charts.php`, { method: 'POST', body: fd });
  const json = await res.json();
  if (json.status !== 'success' || !Array.isArray(json.data)) throw new Error(json.message || 'No se pudo cargar la gráfica.');
  return json.data;
};

const useGrafica = (op, campos) => {
  const llave = JSON.stringify(campos || {});
  const [estado, setEstado] = useState({ datos: [], cargando: true, error: '' });

  const cargar = useCallback(async () => {
    setEstado((previo) => ({ ...previo, cargando: true, error: '' }));
    try {
      setEstado({ datos: await pedirGrafica(op, JSON.parse(llave)), cargando: false, error: '' });
    } catch (err) {
      setEstado({ datos: [], cargando: false, error: err.message || 'No se pudo cargar la gráfica.' });
    }
  }, [op, llave]);

  useEffect(() => { cargar(); }, [cargar]);
  return { ...estado, recargar: cargar };
};

const Segmentado = ({ valor, opciones, onChange }) => (
  <ToggleButtonGroup exclusive size="small" value={valor} onChange={(_, v) => v !== null && onChange(v)}>
    {opciones.map((o) => (
      <ToggleButton key={o.valor} value={o.valor}>{o.etiqueta}</ToggleButton>
    ))}
  </ToggleButtonGroup>
);

const Tarjeta = ({ titulo, descripcion, accion, children, sx }) => (
  <Paper elevation={0} sx={{ p: { xs: 2, md: 3 }, borderRadius: '8px', border: '1px solid var(--line)', ...sx }}>
    <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={2} flexWrap="wrap" sx={{ mb: 2 }}>
      <Box>
        <Typography fontWeight={650} color="var(--fg)">{titulo}</Typography>
        {descripcion && <Typography variant="caption" color="var(--fg-subtle)">{descripcion}</Typography>}
      </Box>
      {accion}
    </Stack>
    {children}
  </Paper>
);

const Estado = ({ cargando, error, vacio, onReintentar, children }) => {
  if (cargando) {
    return (
      <Stack alignItems="center" justifyContent="center" sx={{ height: ALTO_GRAFICA }}>
        <CircularProgress size={24} />
      </Stack>
    );
  }
  if (error) {
    return (
      <Stack alignItems="center" justifyContent="center" spacing={1} sx={{ height: ALTO_GRAFICA }}>
        <Typography variant="body2" color="var(--red-700)">{error}</Typography>
        <Button size="small" startIcon={<RefreshIcon />} onClick={onReintentar} sx={{ textTransform: 'none', fontWeight: 600 }}>
          Reintentar
        </Button>
      </Stack>
    );
  }
  if (vacio) {
    return (
      <Stack alignItems="center" justifyContent="center" sx={{ height: ALTO_GRAFICA }}>
        <Typography variant="body2" color="var(--fg-subtle)">No hay datos en este rango.</Typography>
      </Stack>
    );
  }
  return children;
};

const Indicador = ({ etiqueta, valor, detalle, cambio, subirEsBueno }) => {
  const hayCambio = cambio !== null && cambio !== undefined;
  const sube = hayCambio && cambio > 0;
  const bueno = hayCambio && (sube === subirEsBueno);
  const color = !hayCambio || Math.abs(cambio) < 0.005 ? 'var(--fg-subtle)' : bueno ? 'var(--green-700)' : 'var(--red-700)';
  const Flecha = sube ? ArrowUpwardIcon : ArrowDownwardIcon;
  return (
    <Paper elevation={0} sx={{ p: 2.5, borderRadius: '8px', border: '1px solid var(--line)' }}>
      <Typography sx={{ ...SECTION_LABEL_SX }}>{etiqueta}</Typography>
      <Typography sx={{ fontSize: '1.75rem', fontWeight: 650, color: 'var(--fg)', lineHeight: 1.2, mt: 0.75, fontVariantNumeric: 'lining-nums' }}>
        {valor}
      </Typography>
      <Stack direction="row" alignItems="center" spacing={0.5} sx={{ mt: 0.5, minHeight: 20 }}>
        {hayCambio && (
          <Stack direction="row" alignItems="center" sx={{ color }}>
            <Flecha sx={{ fontSize: 14 }} />
            <Typography variant="caption" fontWeight={650}>{`${Math.abs(cambio * 100).toFixed(1)}%`}</Typography>
          </Stack>
        )}
        <Typography variant="caption" color="var(--fg-subtle)" noWrap>{detalle}</Typography>
      </Stack>
    </Paper>
  );
};

const FACTURACION = [
  { valor: 'chart_finances', etiqueta: 'Global' },
  { valor: 'chart_finances_rts', etiqueta: 'RTS' },
];

export default function Reports() {
  const [meses, setMeses] = useState(12);
  const [fuenteFacturacion, setFuenteFacturacion] = useState('chart_finances');
  const [periodoPrecio, setPeriodoPrecio] = useState('week');
  const [reporteTotalOpen, setReporteTotalOpen] = useState(false);

  const finanzas = useGrafica('chart_finances');
  const rts = useGrafica('chart_finances_rts');
  const mantenimiento = useGrafica('chart_maintenance_costs');
  const diesel = useGrafica('chart_diesel_table');
  const precios = useGrafica('chart_diesel_cost', { period: periodoPrecio });

  const finanzasGlobal = useMemo(() => finanzasPorMes(finanzas.datos), [finanzas.datos]);
  const fuente = fuenteFacturacion === 'chart_finances' ? finanzas : rts;
  const facturacion = useMemo(
    () => ultimosMeses(fuenteFacturacion === 'chart_finances' ? finanzasGlobal : finanzasPorMes(rts.datos), meses),
    [fuenteFacturacion, finanzasGlobal, rts.datos, meses],
  );
  const mtto = useMemo(() => ultimosMeses(mantenimientoPorMes(mantenimiento.datos), meses), [mantenimiento.datos, meses]);
  const dieselMeses = useMemo(() => ultimosMeses(dieselPorMes(diesel.datos), meses), [diesel.datos, meses]);
  const serieDePrecio = useMemo(() => preciosEnRango(precios.datos, meses, periodoPrecio), [precios.datos, meses, periodoPrecio]);

  const indicadores = useMemo(() => {
    const fac = mesCerrado(finanzasGlobal);
    const man = mesCerrado(mantenimientoPorMes(mantenimiento.datos));
    const die = mesCerrado(dieselPorMes(diesel.datos));
    const enRango = ultimosMeses(finanzasGlobal, meses);
    const facturadoRango = suma(enRango, 'facturado');
    const porCobrar = suma(enRango, 'porCobrar');
    return [
      {
        etiqueta: `Facturado${fac.ultimo ? ` · ${fac.ultimo.etiqueta}` : ''}`,
        valor: dinero(fac.ultimo?.facturado),
        cambio: variacion(fac.ultimo?.facturado, fac.anterior?.facturado),
        detalle: fac.anterior ? `vs ${fac.anterior.etiqueta}` : '',
        subirEsBueno: true,
      },
      {
        etiqueta: `Por cobrar · ${meses} meses`,
        valor: dinero(porCobrar),
        cambio: null,
        detalle: facturadoRango > 0 ? `${((porCobrar / facturadoRango) * 100).toFixed(1)}% de lo facturado` : '',
        subirEsBueno: false,
      },
      {
        etiqueta: `Mantenimiento${man.ultimo ? ` · ${man.ultimo.etiqueta}` : ''}`,
        valor: dinero(man.ultimo?.total),
        cambio: variacion(man.ultimo?.total, man.anterior?.total),
        detalle: man.anterior ? `vs ${man.anterior.etiqueta}` : '',
        subirEsBueno: false,
      },
      {
        etiqueta: `Diesel por galón${die.ultimo ? ` · ${die.ultimo.etiqueta}` : ''}`,
        valor: dinero(die.ultimo?.precio, 2),
        cambio: variacion(die.ultimo?.precio, die.anterior?.precio),
        detalle: die.anterior ? `vs ${die.anterior.etiqueta}` : '',
        subirEsBueno: false,
      },
    ];
  }, [finanzasGlobal, mantenimiento.datos, diesel.datos, meses]);

  const promedioMtto = promedio(mtto.map((m) => m.total));
  const totalGalones = suma(dieselMeses, 'galones');
  const totalMonto = suma(dieselMeses, 'monto');
  const totalFleetone = suma(dieselMeses, 'fleetone');

  return (
    <Box sx={PAGE_SHELL_SX}>
      <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', md: 'flex-end' }} gap={2} sx={{ mb: 3 }}>
        <Box>
          <Typography variant="overline" sx={PAGE_OVERLINE_SX}>Reportes</Typography>
          <Typography variant="h4" fontWeight={650} color="var(--fg)" sx={PAGE_TITLE_SX}>Reportes financieros</Typography>
          <Typography variant="body2" color="var(--fg-subtle)" sx={{ mt: 0.5 }}>
            Facturación, cobranza, mantenimiento y diesel mes por mes.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Segmentado valor={meses} opciones={RANGOS_HISTORIAL} onChange={setMeses} />
          <Button variant="contained" startIcon={<AssessmentIcon />} onClick={() => setReporteTotalOpen(true)} sx={{ ...DARK_BTN_SX, py: 0.9 }}>
            Reporte total
          </Button>
        </Stack>
      </Stack>

      <ReporteTotalModal open={reporteTotalOpen} onClose={() => setReporteTotalOpen(false)} />

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' }, mb: 3 }}>
        {indicadores.map((i) => <Indicador key={i.etiqueta} {...i} />)}
      </Box>

      <Stack spacing={3}>
        <Tarjeta
          titulo="Facturación y cobranza"
          descripcion="La barra completa es lo facturado en el mes de entrega; la parte naranja es lo que falta cobrar."
          accion={<Segmentado valor={fuenteFacturacion} opciones={FACTURACION} onChange={setFuenteFacturacion} />}
        >
          <Estado cargando={fuente.cargando} error={fuente.error} vacio={facturacion.length === 0} onReintentar={fuente.recargar}>
            <BarChart
              dataset={facturacion}
              height={ALTO_GRAFICA + 40}
              xAxis={[{ dataKey: 'etiqueta', scaleType: 'band', categoryGapRatio: 0.4 }]}
              yAxis={EJE_DINERO}
              series={[
                { dataKey: 'cobrado', label: 'Cobrado', stack: 'facturado', color: AZUL, valueFormatter: (v) => dinero(v) },
                { dataKey: 'porCobrar', label: 'Por cobrar', stack: 'facturado', color: NARANJA, valueFormatter: (v) => dinero(v) },
              ]}
              grid={{ horizontal: true }}
              borderRadius={4}
              slotProps={{ legend: { position: { vertical: 'top', horizontal: 'start' } } }}
              sx={GRAFICA_SX}
            />
          </Estado>
        </Tarjeta>

        <Tarjeta
          titulo="Gastos de mantenimiento"
          descripcion={mtto.length > 0 ? `Promedio de ${dinero(promedioMtto)} al mes en el rango` : undefined}
        >
          <Estado cargando={mantenimiento.cargando} error={mantenimiento.error} vacio={mtto.length === 0} onReintentar={mantenimiento.recargar}>
            <BarChart
              dataset={mtto}
              height={ALTO_GRAFICA}
              xAxis={[{ dataKey: 'etiqueta', scaleType: 'band', categoryGapRatio: 0.45 }]}
              yAxis={EJE_DINERO}
              series={[{ dataKey: 'total', label: 'Mantenimiento', color: AZUL, valueFormatter: (v) => dinero(v) }]}
              grid={{ horizontal: true }}
              borderRadius={4}
              hideLegend
              sx={GRAFICA_SX}
            >
              <ChartsReferenceLine
                y={promedioMtto}
                label="Promedio"
                labelAlign="end"
                lineStyle={{ stroke: 'var(--fg-muted)', strokeDasharray: '4 4', strokeWidth: 1.5 }}
                labelStyle={{ fill: 'var(--fg-muted)', fontSize: 11, fontWeight: 600 }}
              />
            </BarChart>
          </Estado>
        </Tarjeta>

        <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, minmax(0, 1fr))' } }}>
          <Tarjeta
            titulo="Precio del diesel por galón"
            descripcion="Precio promedio pagado en cada periodo"
            accion={<Segmentado valor={periodoPrecio} opciones={PERIODOS_PRECIO} onChange={setPeriodoPrecio} />}
          >
            <Estado cargando={precios.cargando} error={precios.error} vacio={serieDePrecio.length === 0} onReintentar={precios.recargar}>
              <LineChart
                dataset={serieDePrecio}
                height={ALTO_GRAFICA}
                xAxis={[{ dataKey: 'etiqueta', scaleType: 'point' }]}
                yAxis={[{ valueFormatter: (v) => `$${Number(v).toFixed(2)}`, width: 52 }]}
                series={[{
                  dataKey: 'precio', label: 'Precio por galón', color: AZUL, curve: 'monotoneX',
                  showMark: periodoPrecio === 'month', valueFormatter: (v) => dinero(v, 2),
                }]}
                grid={{ horizontal: true }}
                hideLegend
                sx={{ ...GRAFICA_SX, '& .ImaLineElement-root': { strokeWidth: 2 } }}
              />
            </Estado>
          </Tarjeta>

          <Tarjeta titulo="Gasto en diesel" descripcion="Total cargado al mes y cuánto de eso fue con FleetOne">
            <Estado cargando={diesel.cargando} error={diesel.error} vacio={dieselMeses.length === 0} onReintentar={diesel.recargar}>
              <BarChart
                dataset={dieselMeses}
                height={ALTO_GRAFICA}
                xAxis={[{ dataKey: 'etiqueta', scaleType: 'band', categoryGapRatio: 0.35, barGapRatio: 0.15 }]}
                yAxis={EJE_DINERO}
                series={[
                  { dataKey: 'monto', label: 'Total', color: AZUL, valueFormatter: (v) => dinero(v) },
                  { dataKey: 'fleetone', label: 'FleetOne', color: NARANJA, valueFormatter: (v) => dinero(v) },
                ]}
                grid={{ horizontal: true }}
                borderRadius={4}
                slotProps={{ legend: { position: { vertical: 'top', horizontal: 'start' } } }}
                sx={GRAFICA_SX}
              />
            </Estado>
          </Tarjeta>
        </Box>

        <Tarjeta titulo="Detalle de diesel por mes" descripcion="Galones, gasto y precio promedio de cada mes del rango">
          {diesel.cargando ? (
            <Stack alignItems="center" sx={{ py: 5 }}><CircularProgress size={24} /></Stack>
          ) : (
            <TableContainer sx={{ ...TABLE_CONTAINER_SX, maxHeight: 480 }}>
              <Table stickyHeader size="small">
                <TableHead>
                  <TableRow sx={HEADER_ROW_SX}>
                    <TableCell sx={{ ...HEADER_CELL_SX, bgcolor: 'var(--surface-2)' }}>Mes</TableCell>
                    <TableCell align="right" sx={{ ...HEADER_CELL_SX, bgcolor: 'var(--surface-2)' }}>Galones</TableCell>
                    <TableCell align="right" sx={{ ...HEADER_CELL_SX, bgcolor: 'var(--surface-2)' }}>Gasto total</TableCell>
                    <TableCell align="right" sx={{ ...HEADER_CELL_SX, bgcolor: 'var(--surface-2)' }}>FleetOne</TableCell>
                    <TableCell align="right" sx={{ ...HEADER_CELL_SX, bgcolor: 'var(--surface-2)' }}>Precio promedio</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {[...dieselMeses].reverse().map((m) => (
                    <TableRow key={m.periodo} hover>
                      <TableCell sx={{ color: 'var(--fg)', fontWeight: 600, textTransform: 'capitalize' }}>{m.etiqueta}</TableCell>
                      <TableCell align="right" sx={{ color: 'var(--fg-2)', fontVariantNumeric: 'lining-nums' }}>{numero(m.galones, 2)}</TableCell>
                      <TableCell align="right" sx={{ color: 'var(--fg-2)', fontVariantNumeric: 'lining-nums' }}>{dinero(m.monto, 2)}</TableCell>
                      <TableCell align="right" sx={{ color: 'var(--fg-2)', fontVariantNumeric: 'lining-nums' }}>{dinero(m.fleetone, 2)}</TableCell>
                      <TableCell align="right" sx={{ color: 'var(--fg)', fontWeight: 600, fontVariantNumeric: 'lining-nums' }}>{dinero(m.precio, 2)}</TableCell>
                    </TableRow>
                  ))}
                  {dieselMeses.length > 0 && (
                    <TableRow sx={{ bgcolor: 'var(--surface-2)', '& td': { fontWeight: 650, color: 'var(--fg)', fontVariantNumeric: 'lining-nums' } }}>
                      <TableCell>Total</TableCell>
                      <TableCell align="right">{numero(totalGalones, 2)}</TableCell>
                      <TableCell align="right">{dinero(totalMonto, 2)}</TableCell>
                      <TableCell align="right">{dinero(totalFleetone, 2)}</TableCell>
                      <TableCell align="right">{dinero(totalGalones > 0 ? totalMonto / totalGalones : 0, 2)}</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Tarjeta>
      </Stack>
    </Box>
  );
}
