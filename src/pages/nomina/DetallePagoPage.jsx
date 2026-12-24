import { Button, Chip, Container, Grid, Typography } from "../../shared/ui/piezas"
import { useNavigate, useParams } from "react-router-dom"
import {
  ArrowBack as ArrowBackIcon,
  MonetizationOn as MonetizationOnIcon,
  PeopleAlt as PeopleAltIcon,
} from "../../shared/ui/iconos"

import { DataTable, PageHeader, StatCard } from "../../shared/ui"
import { CHIP_SX, CELL_STRONG_SX, GHOST_BTN_SX, SECTION_LABEL_SX } from "../../shared/ui/estilos"
import {
  ESTADO_PERIODO,
  etiquetaPeriodo,
  plantillaTotal,
  usePeriodos,
  useDetallePeriodo,
} from "../../entities/payroll"
import { COLOR, TINTE } from "../../shared/ui/tokens"
import { mensajeDeError } from '../../shared/api'
import { contar } from "../../shared/lib/plural"

const CHIP_NEUTRO_SX = { ...CHIP_SX, bgcolor: COLOR.LIENZO, color: COLOR.TEXTO_SUAVE, border: `1px solid ${COLOR.BORDE}` }

const dinero = (monto, locale) =>
  `$${Number(monto).toLocaleString(locale, { minimumFractionDigits: 2 })}`

/**
 * Desglose por empleado de una semana de nómina.
 *
 * El periodo se saca de la lista de semanas usando el `period_id` de la URL, no
 * del `state` del router. Antes venía por `useLocation().state`, así que la ruta
 * `/detalle-pago/:period_id` **solo funcionaba llegando desde el botón**: recargar
 * la página o compartir el enlace mostraba "Falta contexto de la semana".
 * La lista de semanas ya está cacheada, así que no cuesta una petición extra.
 *
 * @returns {object} La pantalla.
 */
export default function DetallePagoPage() {
  const { period_id: periodId } = useParams()
  const navigate = useNavigate()

  const { data: periodos = [], isLoading: cargandoPeriodos, isError: errorPeriodos } = usePeriodos()
  const periodo = periodos.find((p) => String(p.period_id) === String(periodId))

  const { data: detalles = [], isLoading, isError, error } = useDetallePeriodo(periodo)

  if (cargandoPeriodos) {
    return (
      <Container maxWidth="xl" disableGutters>
        <Typography color="text.secondary" fontStyle="italic">
          Cargando la semana…
        </Typography>
      </Container>
    )
  }

  if (errorPeriodos || !periodo) {
    return (
      <Container maxWidth="xl" disableGutters>
        <Typography color="error" gutterBottom>
          No se encontró la semana {periodId}.
        </Typography>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/nomina")}>
          Volver a nómina
        </Button>
      </Container>
    )
  }

  const columnas = [
    { id: "nombre", label: "Nombre del empleado", ordenable: true, sx: CELL_STRONG_SX },
    { id: "puesto", label: "Puesto", ordenable: true },
    {
      id: "frecuencia_pago",
      label: "Frecuencia",
      ordenable: true,
      render: (d) => <Chip label={d.frecuencia_pago} size="small" sx={CHIP_NEUTRO_SX} />,
    },
    {
      id: "tipo_nomina",
      label: "Divisa / Nómina",
      ordenable: true,
      render: (d) => (
        <Chip
          label={d.tipo_nomina === "MX" ? "MXN" : "USD"}
          size="small"
          sx={d.tipo_nomina === "MX" ? { ...CHIP_SX, bgcolor: COLOR.EXITO_FONDO, color: COLOR.EXITO, border: `1px solid ${COLOR.EXITO_BORDE}` } : { ...CHIP_SX, bgcolor: COLOR.INFO_FONDO, color: COLOR.INFO, border: `1px solid ${COLOR.INFO_BORDE}` }}
        />
      ),
    },
    {
      id: "sueldo",
      label: "Monto a pagar",
      ordenable: true,
      align: "right",
      render: (d) => (
        <Typography
          variant="body2"
          fontWeight={650}
          color={COLOR.TINTA}
          sx={{ fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}
        >
          {dinero(d.sueldo, d.tipo_nomina === "MX" ? "es-MX" : "en-US")}
        </Typography>
      ),
    },
  ]

  return (
    <Container maxWidth="xl" disableGutters>
      <PageHeader
        titulo={`Desglose: ${etiquetaPeriodo(periodo)}`}
        descripcion={
          <>
            Corte al {periodo.fecha_corte || "sin fecha"} · Estado:
            <Chip
              label={periodo.estado}
              size="small"
              sx={
                periodo.estado === ESTADO_PERIODO.AUTORIZADO
                  ? { ...CHIP_NEUTRO_SX, ml: 1 }
                  : { ...CHIP_SX, ml: 1, bgcolor: TINTE.AMBAR.fondo, color: TINTE.AMBAR.texto, border: `1px solid ${TINTE.AMBAR.borde}` }
              }
            />
          </>
        }
        acciones={
          <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate("/nomina")} sx={GHOST_BTN_SX}>
            Volver a Nómina
          </Button>
        }
      />

      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, md: 4 }}>
          <StatCard
            etiqueta="Nómina total (MXN)"
            valor={dinero(periodo.total_mx, "es-MX")}
            pie={`Pagado a ${contar(periodo.emps_mx, "empleado")}`}
            acento={COLOR.EXITO}
            icono={<MonetizationOnIcon fontSize="small" />}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <StatCard
            etiqueta="Nómina total (USD)"
            valor={dinero(periodo.total_us, "en-US")}
            pie={`Pagado a ${contar(periodo.emps_us, "empleado")}`}
            acento={COLOR.INFO}
            icono={<MonetizationOnIcon fontSize="small" />}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <StatCard
            etiqueta="Plantilla total semana"
            valor={`${plantillaTotal(periodo)} empleados`}
            pie="Activos antes de la fecha de corte"
            icono={<PeopleAltIcon fontSize="small" />}
          />
        </Grid>
      </Grid>

      <Typography variant="overline" sx={{ ...SECTION_LABEL_SX, display: "block", mb: 1 }}>
        Desglose por empleado
      </Typography>

      <DataTable
        filas={detalles}
        porPagina={25}
        columnas={columnas}
        claveFila="nombre"
        cargando={isLoading}
        error={isError ? mensajeDeError(error) : null}
        vacio="No hubo empleados registrados activos antes de la fecha de corte."
      />
    </Container>
  )
}
