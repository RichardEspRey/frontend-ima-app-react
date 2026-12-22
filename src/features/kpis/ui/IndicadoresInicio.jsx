import { ChartLineUpIcon } from "@phosphor-icons/react/dist/csr/ChartLineUp";
import { MESES_EN_INICIO, useMisKpis } from '../../../entities/kpi';
import { describirError } from '../../../shared/ui';
import { Boton } from '../../../shared/ui/controles/boton';
import { TarjetaKpi } from './TarjetaKpi';

const LATIDO = 'animate-[latido_1.4s_ease-in-out_infinite] rounded';

const Vacio = ({ titulo, texto, children }) => (
  <div className="flex flex-col items-center rounded-lg border border-line bg-surface px-6 py-12 text-center">
    <ChartLineUpIcon className="mb-3 size-7 text-fg-subtle" />
    <p className="text-base font-semibold text-fg">{titulo}</p>
    <p className="mt-1 max-w-[46ch] text-sm text-fg-muted">{texto}</p>
    {children && <div className="mt-4">{children}</div>}
  </div>
);

const CargandoKpi = () => (
  <div aria-hidden="true" className="rounded-lg border border-line bg-surface p-5">
    <div className={`h-4 w-40 bg-surface-4 ${LATIDO}`} />
    <div className={`mt-5 h-8 w-24 bg-surface-4 ${LATIDO}`} />
    <div className={`mt-5 h-24 bg-surface-3 ${LATIDO}`} />
  </div>
);

/**
 * Los KPIs asignados a quien tiene la sesión, para la columna derecha de Inicio.
 *
 * Solo se ven: la meta se cambia en el Gestor de KPIs.
 *
 * @returns {object} Las tarjetas, o el estado de carga, error o sin KPIs.
 */
export function IndicadoresInicio() {
  const { data: kpis, isPending, error, refetch } = useMisKpis();

  if (isPending) return <><CargandoKpi /><CargandoKpi /></>;
  if (error && !kpis?.length) {
    return (
      <Vacio titulo="No se pudieron cargar" texto={describirError(error).mensaje}>
        <Boton variant="contorno" size="sm" onClick={() => refetch()}>Volver a intentar</Boton>
      </Vacio>
    );
  }
  if (!kpis?.length) {
    return <Vacio titulo="Sin indicadores asignados" texto="Cuando te asignen KPIs en el Gestor de KPIs aparecerán aquí, mes por mes." />;
  }

  return (
    <>
      {kpis.map((kpi) => (
        <TarjetaKpi key={kpi.clave} kpi={kpi} meses={MESES_EN_INICIO} />
      ))}
    </>
  );
}
