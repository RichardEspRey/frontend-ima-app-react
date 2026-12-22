import { Children, useEffect, useId, useRef, useState } from 'react';
import { cn } from '../clases';
import { claseSx } from './estilo';

const COLORES = ['var(--blue-600)', 'var(--amber-600)', 'var(--green-600)', 'var(--violet-600)', 'var(--cyan-600)', 'var(--red-600)'];
const ALTO_EJE = 28;

const useAncho = () => {
  const ref = useRef(null);
  const [ancho, setAncho] = useState(0);
  useEffect(() => {
    if (!ref.current) return undefined;
    const observador = new ResizeObserver(([e]) => setAncho(Math.floor(e.contentRect.width)));
    observador.observe(ref.current);
    return () => observador.disconnect();
  }, []);
  return [ref, ancho];
};

const pasoBonito = (rango, divisiones) => {
  const crudo = rango / divisiones || 1;
  const base = 10 ** Math.floor(Math.log10(crudo));
  const parte = crudo / base;
  const factor = parte <= 1 ? 1 : parte <= 2 ? 2 : parte <= 2.5 ? 2.5 : parte <= 5 ? 5 : 10;
  return factor * base;
};

/**
 * Calcula los valores redondos del eje.
 *
 * @param {number} minimo Valor menor.
 * @param {number} maximo Valor mayor.
 * @param {number} [divisiones] Cuántas divisiones buscar.
 * @returns {Array.<number>} Las marcas.
 */
export const marcasDe = (minimo, maximo, divisiones = 5) => {
  if (minimo === maximo) return minimo === 0 ? [0, 1] : [Math.min(0, minimo), Math.max(0, maximo)];
  const paso = pasoBonito(maximo - minimo, divisiones);
  const desde = Math.floor(minimo / paso + 1e-9) * paso;
  const pasos = Math.ceil((maximo - desde) / paso - 1e-9);
  return Array.from({ length: pasos + 1 }, (_, i) => Number((desde + i * paso).toPrecision(12)));
};

/**
 * Agrupa las series y calcula dónde empieza y termina cada barra.
 *
 * @param {Array.<object>} dataset Filas con los datos.
 * @param {Array.<object>} series Series a dibujar.
 * @returns {Array.<object>} Los grupos con sus columnas.
 */
export const apilar = (dataset, series) => {
  const grupos = [];
  series.forEach((s, i) => {
    const llave = s.stack ?? `suelta-${i}`;
    let grupo = grupos.find((g) => g.llave === llave);
    if (!grupo) { grupo = { llave, series: [] }; grupos.push(grupo); }
    grupo.series.push({ ...s, color: s.color ?? COLORES[i % COLORES.length] });
  });
  grupos.forEach((g) => {
    if (g.series[0].stackOrder !== 'descending') return;
    const total = (s) => dataset.reduce((t, f) => t + (Number(f[s.dataKey]) || 0), 0);
    g.series.sort((a, b) => total(b) - total(a));
  });
  return grupos.map((g) => ({
    ...g,
    columnas: dataset.map((fila) => {
      let arriba = 0;
      let abajo = 0;
      return g.series.map((s) => {
        const v = Number(fila[s.dataKey]) || 0;
        const desde = v >= 0 ? arriba : abajo;
        if (v >= 0) arriba += v;
        else abajo += v;
        return { serie: s, valor: v, desde, hasta: desde + v };
      });
    }),
  }));
};

const rutaBarra = (x, y, w, h, r, haciaArriba) => {
  const k = Math.min(r, w / 2, h);
  if (haciaArriba) return `M${x},${y + h}V${y + k}Q${x},${y} ${x + k},${y}H${x + w - k}Q${x + w},${y} ${x + w},${y + k}V${y + h}Z`;
  return `M${x},${y}V${y + h - k}Q${x},${y + h} ${x + k},${y + h}H${x + w - k}Q${x + w},${y + h} ${x + w},${y + h - k}V${y}Z`;
};

const Leyenda = ({ series }) => (
  <ul className="ImaGrafica-leyenda">
    {series.map((s) => <li key={s.dataKey}><span style={{ background: s.color }} />{s.label}</li>)}
  </ul>
);

const Marco = ({ dataset, series, height, xAxis, yAxis, minimo, maximo, hideLegend, sx, className, pintar, encima }) => {
  const [ref, ancho] = useAncho();
  const [activo, setActivo] = useState(null);
  const eje = yAxis?.[0] ?? {};
  const formato = eje.valueFormatter ?? ((v) => v);
  const izquierda = eje.width ?? 48;
  const marcas = marcasDe(minimo, maximo);
  const bajo = marcas[0];
  const alto = marcas[marcas.length - 1];
  const altoUtil = height - ALTO_EJE - 12;
  const anchoUtil = Math.max(0, ancho - izquierda - 8);
  const y = (v) => 12 + altoUtil * (1 - (v - bajo) / (alto - bajo || 1));
  const banda = dataset.length ? anchoUtil / dataset.length : 0;
  const llaveX = xAxis?.[0]?.dataKey;
  const cada = Math.max(1, Math.ceil(56 / (banda || 56)));
  const conColor = series.map((s, i) => ({ ...s, color: s.color ?? COLORES[i % COLORES.length] }));

  const mover = (e) => {
    const caja = e.currentTarget.getBoundingClientRect();
    const i = Math.floor((e.clientX - caja.left - izquierda) / (banda || 1));
    setActivo(i >= 0 && i < dataset.length ? i : null);
  };

  const filas = activo === null || !dataset[activo] ? [] : conColor
    .map((s) => ({ s, texto: s.valueFormatter ? s.valueFormatter(dataset[activo][s.dataKey], { dataIndex: activo }) : dataset[activo][s.dataKey] }))
    .filter((f) => f.texto !== null && f.texto !== undefined);
  const centro = izquierda + banda * ((activo ?? 0) + 0.5);
  const aLaIzquierda = centro > ancho * 0.6;

  return (
    <div className={cn('ImaGrafica-root', className, claseSx(sx))}>
      {!hideLegend && <Leyenda series={conColor} />}
      <div ref={ref} className="ImaGrafica-lienzo" style={{ height }}>
        {ancho > 0 && (
          <svg width={ancho} height={height} role="img" aria-label={conColor.map((s) => s.label).join(', ')} onMouseMove={mover} onMouseLeave={() => setActivo(null)}>
            {marcas.map((m) => (
              <g key={m}>
                <line x1={izquierda} x2={ancho - 8} y1={y(m)} y2={y(m)} className={m === 0 ? 'ImaGrafica-cero' : 'ImaGrafica-guia'} />
                <text x={izquierda - 8} y={y(m)} dy="0.32em" textAnchor="end">{formato(m)}</text>
              </g>
            ))}
            {activo !== null && <rect x={izquierda + banda * activo} y={12} width={banda} height={altoUtil} className="ImaGrafica-columna" />}
            {pintar({ y, banda, izquierda, activo })}
            {encima?.({ y, izquierda, ancho })}
            {dataset.map((fila, i) => (i % cada === 0 ? (
              <text key={i} x={izquierda + banda * (i + 0.5)} y={height - 8} textAnchor="middle">{fila[llaveX]}</text>
            ) : null))}
          </svg>
        )}
        {filas.length > 0 && (
          <div className="ImaGrafica-detalle" style={aLaIzquierda ? { right: ancho - centro + 14 } : { left: centro + 14 }}>
            <strong>{dataset[activo][llaveX]}</strong>
            {filas.map(({ s, texto }) => (
              <div key={s.dataKey}><span style={{ background: s.color }} /><span>{s.label}</span><b>{texto}</b></div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Una línea de referencia; BarChart la lee y la dibuja.
 *
 * @returns {object} La pieza.
 */
export const ChartsReferenceLine = () => null;

const Referencia = ({ linea, y, izquierda, ancho }) => (
  <g>
    <line x1={izquierda} x2={ancho - 8} y1={y(linea.y)} y2={y(linea.y)} style={{ stroke: 'var(--fg-muted)', ...linea.lineStyle }} />
    <text x={ancho - 10} y={y(linea.y) - 6} textAnchor="end" style={linea.labelStyle}>{linea.label}</text>
  </g>
);

const colorPorValor = (eje, valor, color) => {
  const mapa = eje?.colorMap;
  if (mapa?.type !== 'piecewise') return color;
  const i = mapa.thresholds.findIndex((t) => valor < t);
  return mapa.colors[i === -1 ? mapa.colors.length - 1 : i];
};

/**
 * Una gráfica de barras.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {Array.<object>} [props.dataset] Filas con los datos.
 * @param {Array.<object>} [props.series] Series a dibujar.
 * @param {number} [props.height] Alto en píxeles.
 * @param {Array.<object>} [props.xAxis] Eje horizontal.
 * @param {Array.<object>} [props.yAxis] Eje vertical.
 * @param {number} [props.borderRadius] Radio de la punta de las barras.
 * @param {boolean} [props.hideLegend] Si se oculta la leyenda.
 * @param {object} [props.sx] Estilos puntuales.
 * @param {string} [props.className] Clases adicionales.
 * @param {object} props.children Contenido.
 * @returns {object} La pieza.
 */
export const BarChart = ({ dataset = [], series = [], height = 300, xAxis, yAxis, borderRadius = 0, hideLegend = false, sx, className, children }) => {
  const grupos = apilar(dataset, series);
  const valores = grupos.flatMap((g) => g.columnas.flat().map((c) => c.hasta));
  const lineas = Children.toArray(children).filter((c) => c?.type === ChartsReferenceLine).map((c) => c.props);
  const minimo = Math.min(0, ...valores);
  const maximo = Math.max(0, ...valores, ...lineas.map((l) => Number(l.y) || 0));
  const separacion = xAxis?.[0]?.categoryGapRatio ?? 0.35;

  return (
    <Marco
      dataset={dataset} series={series} height={height} xAxis={xAxis} yAxis={yAxis} minimo={minimo} maximo={maximo} hideLegend={hideLegend} sx={sx} className={className}
      encima={(m) => lineas.map((l, i) => <Referencia key={i} linea={l} {...m} />)}
      pintar={({ y, banda, izquierda, activo }) => {
        const util = Math.min(banda * (1 - separacion), 72 * grupos.length);
        const anchoBarra = Math.max(1, (util - 3 * (grupos.length - 1)) / grupos.length);
        return grupos.map((g, gi) => g.columnas.map((columna, i) => {
          const conValor = columna.filter((c) => c.valor !== 0);
          const x = izquierda + banda * (i + 0.5) - util / 2 + gi * (anchoBarra + 3);
          return conValor.map((c, ci) => {
            const arriba = y(Math.max(c.desde, c.hasta));
            const altura = Math.max(1, Math.abs(y(c.desde) - y(c.hasta)));
            const extremo = !conValor.slice(ci + 1).some((o) => o.valor > 0 === c.valor > 0);
            return (
              <path
                key={`${g.llave}-${i}-${c.serie.dataKey}`}
                d={rutaBarra(x, arriba, anchoBarra, altura, extremo ? borderRadius : 0, c.valor >= 0)}
                style={{ fill: colorPorValor(yAxis?.[0], c.valor, c.serie.color), opacity: activo === null || activo === i ? 1 : 0.55 }}
              />
            );
          });
        }));
      }}
    />
  );
};

/**
 * Una gráfica de líneas.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {Array.<object>} [props.dataset] Filas con los datos.
 * @param {Array.<object>} [props.series] Series a dibujar.
 * @param {number} [props.height] Alto en píxeles.
 * @param {Array.<object>} [props.xAxis] Eje horizontal.
 * @param {Array.<object>} [props.yAxis] Eje vertical.
 * @param {boolean} [props.hideLegend] Si se oculta la leyenda.
 * @param {object} [props.sx] Estilos puntuales.
 * @param {string} [props.className] Clases adicionales.
 * @returns {object} La pieza.
 */
export const LineChart = ({ dataset = [], series = [], height = 300, xAxis, yAxis, hideLegend = false, sx, className }) => {
  const id = useId();
  const valores = series.flatMap((s) => dataset.map((f) => f[s.dataKey]).filter((v) => v !== null && v !== undefined && v !== '').map(Number)).filter(Number.isFinite);
  const minimo = valores.length ? Math.min(...valores) : 0;
  const maximo = valores.length ? Math.max(...valores) : 1;
  const holgura = minimo === maximo ? Math.abs(maximo) * 0.1 || 1 : 0;

  return (
    <Marco
      dataset={dataset} series={series} height={height} xAxis={xAxis} yAxis={yAxis} minimo={minimo - holgura} maximo={maximo + holgura} hideLegend={hideLegend} sx={sx} className={className}
      pintar={({ y, banda, izquierda, activo }) => series.map((s, si) => {
        const color = s.color ?? COLORES[si % COLORES.length];
        const puntos = dataset.map((f, i) => ({ i, v: f[s.dataKey], x: izquierda + banda * (i + 0.5) })).filter((p) => p.v !== null && p.v !== undefined && p.v !== '' && Number.isFinite(Number(p.v)));
        return (
          <g key={`${id}-${s.dataKey}`}>
            <polyline points={puntos.map((p) => `${p.x},${y(Number(p.v))}`).join(' ')} style={{ stroke: color }} className="ImaGrafica-linea" />
            {puntos.filter((p) => s.showMark || p.i === activo || puntos.length === 1).map((p) => <circle key={p.i} cx={p.x} cy={y(Number(p.v))} r={p.i === activo ? 5 : 3.5} style={{ fill: color }} className="ImaGrafica-punto" />)}
          </g>
        );
      })}
    />
  );
};
