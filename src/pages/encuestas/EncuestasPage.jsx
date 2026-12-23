import { Fragment, useMemo, useState } from "react"
import {
  Autocomplete,
  Box,
  Button,
  Chip,
  CircularProgress,
  Collapse,
  IconButton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "../../shared/ui/piezas"
import {
  KeyboardArrowDown as KeyboardArrowDownIcon,
  KeyboardArrowUp as KeyboardArrowUpIcon,
  RateReviewOutlined as RateReviewOutlinedIcon,
} from "../../shared/ui/iconos"

import {
  encuestaParaPendiente,
  fechaUtcLocal,
  generaPendientes,
  operadoresParaFiltro,
  useCalificaciones,
  useCatalogoEncuestas,
  useDetalleEncuesta,
  usePendientesEncuestas,
  useRespondidasEncuestas,
} from "../../entities/survey"
import { TIPO_UNIDAD, useUnidades } from "../../entities/unit"
import { DialogoCalificacion, EncuestaDialog } from "../../features/surveys"
import { formatoCalificacion } from "../../shared/lib/calificacion"
import {
  BotonActualizar,
  CELL_MUTED_SX,
  CELL_STRONG_SX,
  CELL_SX,
  CHIP_INFO_SX,
  CHIP_SX,
  CHIP_WARN_SX,
  ChipCalificacion,
  DARK_BTN_SX,
  EstadoError,
  HEADER_CELL_SX,
  HEADER_ROW_SX,
  PAGE_SHELL_SX,
  PageHeader,
  Paginacion,
  Pestanas,
  TABLE_CONTAINER_SX,
  usePaginacion,
} from "../../shared/ui"
import { COLOR } from "../../shared/ui/tokens"
import { contar } from "../../shared/lib/plural"

const PESTANA = { PENDIENTES: "pendientes", RESPONDIDAS: "respondidas", OPERADORES: "operadores" }

const CONTENEDOR_SX = { ...TABLE_CONTAINER_SX, bgcolor: COLOR.BLANCO }

function chipDeEstatus(estatus) {
  if (estatus === "Almost Over") return CHIP_INFO_SX
  if (estatus === "Completed") return CHIP_SX
  return CHIP_WARN_SX
}

function Vacio({ columnas, children }) {
  return (
    <TableRow>
      <TableCell colSpan={columnas} align="center" sx={{ py: 5, color: COLOR.TENUE }}>
        {children}
      </TableCell>
    </TableRow>
  )
}

function Pendientes({ catalogo }) {
  const pendientes = usePendientesEncuestas()
  const [filtroEncuesta, setFiltroEncuesta] = useState(null)
  const [respondiendo, setRespondiendo] = useState(null)

  const visibles = useMemo(
    () => (pendientes.data ?? []).filter((f) => !filtroEncuesta || f.encuesta_id === filtroEncuesta.id),
    [pendientes.data, filtroEncuesta],
  )
  const paginacion = usePaginacion(visibles)
  const encuestaAbierta = respondiendo ? encuestaParaPendiente(catalogo, respondiendo) : null

  if (pendientes.error) return <EstadoError error={pendientes.error} onReintentar={pendientes.refetch} />

  return (
    <>
      <Stack direction="row" spacing={2} alignItems="flex-end" sx={{ mb: 2, flexWrap: "wrap", rowGap: 1.5 }}>
        <Autocomplete
          size="small"
          options={catalogo.filter(generaPendientes)}
          getOptionLabel={(e) => e.nombre}
          value={filtroEncuesta}
          onChange={(_e, v) => setFiltroEncuesta(v)}
          renderInput={(params) => <TextField {...params} label="Encuesta" placeholder="Todas" />}
          sx={{ width: 240 }}
        />
        <BotonActualizar onActualizar={() => pendientes.refetch()} actualizando={pendientes.isFetching} />
        <Typography variant="body2" color={COLOR.APAGADO} sx={{ lineHeight: "36px" }}>
          {contar(visibles.length, "pendiente")}
        </Typography>
      </Stack>

      <TableContainer fijarUltima sx={CONTENEDOR_SX}>
        <Table size="small">
          <TableHead>
            <TableRow sx={HEADER_ROW_SX}>
              <TableCell sx={HEADER_CELL_SX}>Viaje</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Operador</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Encuesta</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Estatus del viaje</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Creado</TableCell>
              <TableCell sx={HEADER_CELL_SX} align="right">
                Acción
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {pendientes.isLoading ? (
              <Vacio columnas={6}>
                <CircularProgress size={24} />
              </Vacio>
            ) : visibles.length === 0 ? (
              <Vacio columnas={6}>No hay encuestas pendientes.</Vacio>
            ) : (
              paginacion.visibles.map((f) => (
                <TableRow key={`${f.encuesta_id}:${f.contexto_id}:${f.sujeto_id}`} hover>
                  <TableCell sx={{ ...CELL_STRONG_SX, whiteSpace: "nowrap" }}>{f.contexto}</TableCell>
                  <TableCell sx={CELL_SX}>{f.sujeto}</TableCell>
                  <TableCell sx={CELL_SX}>{f.encuesta}</TableCell>
                  <TableCell>
                    <Chip size="small" label={f.estatus || "—"} sx={chipDeEstatus(f.estatus)} />
                  </TableCell>
                  <TableCell sx={{ ...CELL_MUTED_SX, whiteSpace: "nowrap" }}>{String(f.creado || "").slice(0, 10)}</TableCell>
                  <TableCell align="right">
                    {f.puede_responder ? (
                      <Button
                        size="small"
                        variant="contained"
                        startIcon={<RateReviewOutlinedIcon />}
                        onClick={() => setRespondiendo(f)}
                        sx={{ ...DARK_BTN_SX, px: 2, py: 0.5 }}
                      >
                        Responder
                      </Button>
                    ) : (
                      <Tooltip title="Responder esta encuesta requiere un permiso del Gestor de accesos.">
                        <Typography variant="caption" color={COLOR.TENUE}>
                          Sin permiso para responder
                        </Typography>
                      </Tooltip>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <Paginacion {...paginacion.props} />

      <EncuestaDialog
        abierto={Boolean(encuestaAbierta)}
        encuestas={encuestaAbierta ? [encuestaAbierta] : []}
        contextoId={respondiendo?.contexto_id}
        titulo={respondiendo ? `${respondiendo.encuesta} · #${respondiendo.contexto}` : ""}
        textoConfirmar="Guardar encuesta"
        onCancelar={() => setRespondiendo(null)}
        onGuardado={() => setRespondiendo(null)}
      />
    </>
  )
}

function FilaRespondida({ fila }) {
  const [abierta, setAbierta] = useState(false)
  const detalle = useDetalleEncuesta(fila.id, abierta)

  return (
    <Fragment>
      <TableRow hover>
        <TableCell padding="checkbox">
          <IconButton aria-label={abierta ? "Ocultar detalle" : "Ver detalle"} aria-expanded={Boolean(abierta)} size="small" onClick={() => setAbierta((a) => !a)}>
            {abierta ? <KeyboardArrowUpIcon /> : <KeyboardArrowDownIcon />}
          </IconButton>
        </TableCell>
        <TableCell sx={{ ...CELL_STRONG_SX, whiteSpace: "nowrap" }}>{fila.contexto ?? `#${fila.contexto_id}`}</TableCell>
        <TableCell sx={CELL_SX}>{fila.sujeto ?? `#${fila.sujeto_id}`}</TableCell>
        <TableCell sx={CELL_SX}>{fila.encuesta}</TableCell>
        <TableCell>
          <Stack direction="row" spacing={1} alignItems="center">
            <ChipCalificacion valor={fila.calificacion} />
            {fila.completa === false && (
              <Tooltip
                arrow
                title={`Falta: ${fila.faltan.join(", ")}. El viaje no se incluye en la calificación hasta contar con ambas encuestas.`}
              >
                <Chip size="small" label="Incompleto" sx={CHIP_WARN_SX} />
              </Tooltip>
            )}
          </Stack>
        </TableCell>
        <TableCell sx={CELL_MUTED_SX}>{fila.respondio || "—"}</TableCell>
        <TableCell sx={{ ...CELL_MUTED_SX, whiteSpace: "nowrap" }}>{fechaUtcLocal(fila.respondida_en)}</TableCell>
      </TableRow>
      <TableRow>
        <TableCell colSpan={7} sx={{ py: 0, borderBottom: abierta ? undefined : "none" }}>
          <Collapse in={abierta} unmountOnExit>
            <Box sx={{ py: 2, px: 1 }}>
              {detalle.isLoading ? (
                <CircularProgress size={20} />
              ) : (
                <Stack spacing={1}>
                  {(detalle.data ?? []).map((v) => (
                    <Stack key={v.pregunta_id} direction="row" spacing={2} alignItems="baseline">
                      <Typography
                        variant="caption"
                        fontWeight={600}
                        color={COLOR.APAGADO}
                        sx={{ minWidth: 140 }}
                      >
                        {v.categoria}
                      </Typography>
                      <Typography variant="body2" color={COLOR.TEXTO} sx={{ flex: 1 }}>
                        {v.texto}
                      </Typography>
                      <Typography variant="body2" fontWeight={600} color={COLOR.TINTA} sx={{ whiteSpace: "nowrap" }}>
                        {v.etiqueta} ({v.valor})
                      </Typography>
                      <Typography
                        variant="caption"
                        color={COLOR.APAGADO}
                        sx={{ whiteSpace: "nowrap", minWidth: 70, textAlign: "right" }}
                      >
                        {formatoCalificacion(v.obtenidos)} / {formatoCalificacion(v.posibles)} pts
                      </Typography>
                    </Stack>
                  ))}
                  {fila.comentario && (
                    <Typography variant="body2" color={COLOR.TEXTO_SUAVE} sx={{ pt: 1, fontStyle: "italic" }}>
                      «{fila.comentario}»
                    </Typography>
                  )}
                </Stack>
              )}
            </Box>
          </Collapse>
        </TableCell>
      </TableRow>
    </Fragment>
  )
}

function Respondidas({ catalogo }) {
  const conductores = useUnidades(TIPO_UNIDAD.CONDUCTOR)
  const operadores = useMemo(() => operadoresParaFiltro(conductores.data?.unidades), [conductores.data])
  const [filtroEncuesta, setFiltroEncuesta] = useState(null)
  const [filtroOperador, setFiltroOperador] = useState(null)
  const [pagina, setPagina] = useState(0)
  const [porPagina, setPorPagina] = useState(25)

  const respondidas = useRespondidasEncuestas({
    pagina,
    porPagina,
    encuestaId: filtroEncuesta?.id,
    sujetoId: filtroOperador?.sujeto_id,
  })

  if (respondidas.error) return <EstadoError error={respondidas.error} onReintentar={respondidas.refetch} />

  const filas = respondidas.data?.respuestas ?? []

  return (
    <>
      <Stack direction="row" spacing={2} sx={{ mb: 2, flexWrap: "wrap", rowGap: 1.5 }}>
        <Autocomplete
          size="small"
          options={catalogo}
          getOptionLabel={(e) => e.nombre}
          value={filtroEncuesta}
          onChange={(_e, v) => {
            setFiltroEncuesta(v)
            setPagina(0)
          }}
          renderInput={(params) => <TextField {...params} label="Encuesta" placeholder="Todas" />}
          sx={{ width: 240 }}
        />
        <Autocomplete
          size="small"
          options={operadores}
          getOptionLabel={(c) => c.sujeto || `#${c.sujeto_id}`}
          isOptionEqualToValue={(a, b) => a.sujeto_id === b.sujeto_id}
          value={filtroOperador}
          onChange={(_e, v) => {
            setFiltroOperador(v)
            setPagina(0)
          }}
          renderInput={(params) => <TextField {...params} label="Operador" placeholder="Todos" />}
          sx={{ width: 280 }}
        />
      </Stack>

      {conductores.error && <EstadoError error={conductores.error} onReintentar={conductores.refetch} />}

      <TableContainer fijarUltima sx={CONTENEDOR_SX}>
        <Table size="small">
          <TableHead>
            <TableRow sx={HEADER_ROW_SX}>
              <TableCell sx={HEADER_CELL_SX} padding="checkbox" />
              <TableCell sx={HEADER_CELL_SX}>Viaje</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Operador</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Encuesta</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Puntaje de la encuesta</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Respondió</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Fecha</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {respondidas.isLoading ? (
              <Vacio columnas={7}>
                <CircularProgress size={24} />
              </Vacio>
            ) : filas.length === 0 ? (
              <Vacio columnas={7}>No hay encuestas respondidas.</Vacio>
            ) : (
              filas.map((f) => <FilaRespondida key={f.id} fila={f} />)
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <Paginacion
        pagina={pagina}
        porPagina={porPagina}
        total={respondidas.data?.total ?? 0}
        onPagina={setPagina}
        onPorPagina={(cuantas) => {
          setPorPagina(cuantas)
          setPagina(0)
        }}
      />
    </>
  )
}

function Operadores({ operadores, cargando }) {
  const [calificando, setCalificando] = useState(null)
  const ejes = useMemo(() => {
    const vistos = new Map()
    operadores.forEach((c) => c.ejes.forEach((e) => vistos.set(e.categoria_id, e.categoria)))
    return [...vistos].map(([categoria_id, categoria]) => ({ categoria_id, categoria }))
  }, [operadores])
  const ordenados = useMemo(
    () => [...operadores].sort((a, b) => (b.calificacion ?? -1) - (a.calificacion ?? -1)),
    [operadores],
  )
  const columnas = 2 + ejes.length

  return (
    <>
      <TableContainer fijarUltima sx={CONTENEDOR_SX}>
        <Table size="small">
          <TableHead>
            <TableRow sx={HEADER_ROW_SX}>
              <TableCell sx={HEADER_CELL_SX}>Operador</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Calificación</TableCell>
              {ejes.map((e) => (
                <TableCell key={e.categoria_id} sx={HEADER_CELL_SX} align="center">
                  {e.categoria} (1–5)
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {cargando ? (
              <Vacio columnas={columnas}>
                <CircularProgress size={24} />
              </Vacio>
            ) : ordenados.length === 0 ? (
              <Vacio columnas={columnas}>No hay operadores calificados.</Vacio>
            ) : (
              ordenados.map((c) => (
                <TableRow key={c.sujeto_id} hover sx={{ cursor: "pointer" }} onClick={() => setCalificando(c)}>
                  <TableCell sx={CELL_STRONG_SX}>{c.sujeto || `#${c.sujeto_id}`}</TableCell>
                  <TableCell>
                    <ChipCalificacion valor={c.calificacion} cantidad={c.evaluaciones} onClick={() => setCalificando(c)} />
                  </TableCell>
                  {ejes.map((e) => (
                    <TableCell key={e.categoria_id} align="center" sx={{ ...CELL_SX, fontVariantNumeric: "tabular-nums" }}>
                      {formatoCalificacion(c.ejes.find((x) => x.categoria_id === e.categoria_id)?.promedio)}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <DialogoCalificacion
        sujetoId={calificando?.sujeto_id ?? null}
        nombre={calificando?.sujeto}
        onCerrar={() => setCalificando(null)}
      />
    </>
  )
}

/**
 * Encuestas: lo pendiente por calificar, lo ya respondido y el promedio de cada operador.
 *
 * Entra quien tenga `encuestas_ver`. «Responder» solo aparece en las encuestas
 * cuyo permiso tiene la persona; al guardar se refrescan las tres pestañas.
 *
 * @returns {object} La pantalla.
 */
export default function EncuestasPage() {
  const [pestana, setPestana] = useState(PESTANA.PENDIENTES)
  const catalogo = useCatalogoEncuestas()
  const calificaciones = useCalificaciones("conductor")

  return (
    <Box sx={PAGE_SHELL_SX}>
      <PageHeader
        titulo="Encuestas"
      />

      {catalogo.error && <EstadoError error={catalogo.error} onReintentar={catalogo.refetch} />}

      <Pestanas
        valor={pestana}
        onChange={setPestana}
        pestanas={[
          { id: PESTANA.PENDIENTES, etiqueta: "Pendientes" },
          { id: PESTANA.RESPONDIDAS, etiqueta: "Respondidas" },
          { id: PESTANA.OPERADORES, etiqueta: "Por operador" },
        ]}
        sx={{ mb: 3 }}
      />

      {pestana === PESTANA.PENDIENTES && <Pendientes catalogo={catalogo.data ?? []} />}
      {pestana === PESTANA.RESPONDIDAS && (
        <Respondidas catalogo={catalogo.data ?? []} />
      )}
      {pestana === PESTANA.OPERADORES && (
        <Operadores operadores={calificaciones.data ?? []} cargando={calificaciones.isLoading} />
      )}
    </Box>
  )
}
