import { useEffect, useMemo, useState } from "react"
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "../../shared/ui/piezas"
import { Close as CloseIcon, Search as SearchIcon } from "../../shared/ui/iconos"

import {
  RESULTADO, SIGNIFICADO, accionDeFila, describirCambio, etiquetaCampo, explicarResultado, hoyLocal, horaLocal, leerDatos, moduloDe, nombreDeUsuario, rangoEnUtc, restarDias, resultadoDe, textoDeApp, textoDeDato,
  useBitacora, useDetalleBitacora, useFiltrosBitacora,
} from "../../entities/audit"
import { mensajeDeError } from "../../shared/api"
import {
  AvisoCarga, BloqueEsqueleto, BotonActualizar, CARD_SX, CELL_MUTED_SX, CELL_STRONG_SX, CELL_SX, CHIP_DANGER_SX, CHIP_OK_SX,
  CHIP_SX, COLOR, DIALOG_PAPER_SX, FilasEsqueleto, HEADER_CELL_SX, HEADER_ROW_SX, PAGE_SHELL_SX, PageHeader,
  Paginacion, SECTION_LABEL_SX, SIN_DATOS, TABLE_CONTAINER_SX,
} from "../../shared/ui"
import { useAuthStore } from "../../entities/session"

const CHIP_NEUTRO_SX = { ...CHIP_SX, bgcolor: COLOR.LIENZO, color: COLOR.TEXTO_SUAVE, border: `1px solid ${COLOR.BORDE}` }
const CHIPS = {
  [RESULTADO.CORRECTO]: { label: "Correcto", sx: CHIP_OK_SX },
  [RESULTADO.ERROR]: { label: "Error", sx: CHIP_DANGER_SX },
  [RESULTADO.SIN_PROBLEMA]: { label: "Sin problema", sx: CHIP_NEUTRO_SX },
  [RESULTADO.SIN_DATO]: { label: "Sin confirmar", sx: CHIP_NEUTRO_SX },
}
const MONO_SX = { fontFamily: "ui-monospace, monospace", wordBreak: "break-word" }

/**
 * La etiqueta de si una acción salió bien.
 *
 * @param {object} props Propiedades del componente.
 * @param {string} props.valor Uno de `RESULTADO`.
 * @returns {object} El chip.
 */
function Resultado({ valor }) {
  const { label, sx } = CHIPS[valor]
  return <Chip size="small" label={label} sx={sx} />
}

/**
 * Un dato del detalle, con su etiqueta encima.
 *
 * @param {object} props Propiedades del componente.
 * @param {string} props.etiqueta Qué es.
 * @param {object} [props.children] El valor.
 * @returns {object} El bloque.
 */
function Dato({ etiqueta, children }) {
  return (
    <Box sx={{ mb: 1.5 }}>
      <Typography variant="caption" sx={{ ...SECTION_LABEL_SX, display: "block" }}>
        {etiqueta}
      </Typography>
      <Typography variant="body2" component="div" sx={CELL_STRONG_SX}>
        {children || "—"}
      </Typography>
    </Box>
  )
}

/**
 * El detalle de una acción: quién, cuándo, qué se envió y qué cambió.
 *
 * @param {object} props Propiedades del componente.
 * @param {(string|number|null)} props.id El renglón abierto, o `null`.
 * @param {Function} props.onCerrar Qué hacer al cerrar.
 * @returns {object} El diálogo.
 */
function Detalle({ id, onCerrar }) {
  const consulta = useDetalleBitacora(id)
  const fila = consulta.data?.fila
  const cambios = consulta.data?.cambios ?? []
  const datos = fila ? leerDatos(fila.datos) : []
  const explicacion = fila ? explicarResultado(fila) : null

  return (
    <Dialog open={Boolean(id)} onClose={onCerrar} maxWidth="md" fullWidth slotProps={{ paper: { sx: DIALOG_PAPER_SX } }}>
      <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: `1px solid ${COLOR.BORDE}` }}>
        <Typography variant="h6" component="span" fontWeight={650} color={COLOR.TINTA}>
          {fila ? accionDeFila(fila) : "Detalle"}
        </Typography>
        <IconButton size="small" onClick={onCerrar} aria-label="Cerrar">
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>
      <DialogContent sx={{ bgcolor: COLOR.LIENZO, p: 3 }}>
        {consulta.isLoading ? <BloqueEsqueleto alto={220} conTitulo={false} /> : null}
        {consulta.isError ? <Alert severity="error" sx={{ mt: 2 }}>{mensajeDeError(consulta.error)}</Alert> : null}
        {fila ? (
          <Stack spacing={3} sx={{ mt: 2 }}>
            {explicacion ? (
              <Alert severity={resultadoDe(fila) === RESULTADO.ERROR ? "error" : "info"}>
                <Typography variant="body2" fontWeight={600}>{explicacion.motivo}</Typography>
                <Typography variant="body2">{explicacion.consejo}</Typography>
                {fila.mensaje && fila.mensaje !== explicacion.motivo && (
                  <Typography variant="caption" sx={{ display: "block", mt: 1, wordBreak: "break-word" }}>
                    Mensaje del servidor: {fila.mensaje}
                  </Typography>
                )}
              </Alert>
            ) : null}
            <Paper elevation={0} sx={CARD_SX}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Dato etiqueta="Cuándo (hora de Monterrey)">{horaLocal(fila.fecha_utc)}</Dato>
                  <Dato etiqueta="Quién">{nombreDeUsuario(fila) || "Usuario no registrado"}</Dato>
                  <Dato etiqueta="Desde">
                    {textoDeApp(fila, "App sin identificar")}
                    {fila.ip ? ` · ${fila.ip}` : ""}
                  </Dato>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Dato etiqueta="Módulo">{moduloDe(fila.archivo)}</Dato>
                  <Dato etiqueta="Nombre técnico">{`${fila.archivo} · ${fila.op}`}</Dato>
                  <Dato etiqueta="Resultado"><Resultado valor={resultadoDe(fila)} /></Dato>
                </Grid>
              </Grid>
            </Paper>

            <Box>
              <Typography variant="overline" sx={SECTION_LABEL_SX}>Datos que se enviaron</Typography>
              {datos.length === 0 ? (
                <Typography variant="body2" color={COLOR.APAGADO} sx={{ mt: 1 }}>No se enviaron datos.</Typography>
              ) : (
                <TableContainer component={Paper} elevation={0} sx={{ ...TABLE_CONTAINER_SX, mt: 1 }}>
                  <Table size="small">
                    <TableBody>
                      {datos.map(([clave, valor]) => (
                        <TableRow key={clave}>
                          <TableCell sx={{ ...CELL_MUTED_SX, width: 200, fontWeight: 600, verticalAlign: "top" }}>{etiquetaCampo(clave)}</TableCell>
                          <TableCell sx={{ ...CELL_SX, ...MONO_SX, fontSize: "0.8rem" }}>{textoDeDato(clave, valor)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Box>

            <Box>
              <Typography variant="overline" sx={SECTION_LABEL_SX}>Qué cambió</Typography>
              {cambios.length === 0 ? (
                <Typography variant="body2" color={COLOR.APAGADO} sx={{ mt: 1 }}>
                  No hay cambios registrados de esta acción.
                </Typography>
              ) : (
                <Stack spacing={1} sx={{ mt: 1 }}>
                  {cambios.map((c) => describirCambio(c)).map((cambio) => (
                    <Paper key={cambio.id} elevation={0} sx={CARD_SX}>
                      <Typography variant="body2" sx={CELL_STRONG_SX}>{cambio.titulo}</Typography>
                      {cambio.campos.map((c) => (
                        <Typography key={c.campo} variant="body2" sx={{ ...CELL_MUTED_SX, wordBreak: "break-word" }}>
                          {c.etiqueta}: {c.antes} → {c.despues}
                        </Typography>
                      ))}
                      {cambio.datos.map((d) => (
                        <Typography key={d.campo} variant="body2" sx={{ ...CELL_MUTED_SX, wordBreak: "break-word" }}>
                          {d.etiqueta}: {d.valor}
                        </Typography>
                      ))}
                    </Paper>
                  ))}
                </Stack>
              )}
            </Box>

            <Typography variant="caption" color={COLOR.APAGADO}>Petición {fila.peticion}</Typography>
          </Stack>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

/**
 * La bitácora de auditoría: quién hizo cada cambio y cuándo.
 *
 * Solo la ve quien tenga encendido «Ver bitácora» en el Gestor de accesos, aunque sea
 * administrador: ser Admin no basta (decisión de Emiliano, 2026-11-17). Las horas se guardan en UTC y se muestran en hora de Monterrey; los filtros
 * de fecha se convierten antes de pedirlos. La paginación es en el servidor.
 *
 * @returns {object} La pantalla.
 */
export default function BitacoraPage() {
  const permisos = useAuthStore((estado) => estado.userPermissions)
  const puedeVer = permisos?.bitacora_ver === true

  const hoy = hoyLocal()
  const [filtros, setFiltros] = useState({ desde: restarDias(hoy, 6), hasta: hoy, usuario: "", archivo: "", resultado: "", texto: "" })
  const [texto, setTexto] = useState("")
  const [pagina, setPagina] = useState(0)
  const [porPagina, setPorPagina] = useState(25)
  const [abierto, setAbierto] = useState(null)
  const [ayuda, setAyuda] = useState(false)

  const cambiar = (campo, valor) => {
    setFiltros((previos) => ({ ...previos, [campo]: valor }))
    setPagina(0)
  }

  useEffect(() => {
    const espera = setTimeout(() => {
      setFiltros((previos) => (previos.texto === texto.trim() ? previos : { ...previos, texto: texto.trim() }))
      setPagina(0)
    }, 400)
    return () => clearTimeout(espera)
  }, [texto])

  const consulta = useMemo(
    () => ({
      pagina,
      porPagina,
      ...rangoEnUtc(filtros),
      usuario: filtros.usuario,
      archivo: filtros.archivo,
      resultado: filtros.resultado,
      texto: filtros.texto,
    }),
    [pagina, porPagina, filtros],
  )

  const lista = useBitacora(consulta, { habilitada: puedeVer })
  const opciones = useFiltrosBitacora(puedeVer)
  const filas = lista.data?.filas ?? []
  const total = lista.data?.total ?? 0

  const modulos = useMemo(
    () =>
      (opciones.data?.archivos ?? [])
        .map((archivo) => ({ archivo, nombre: moduloDe(archivo) }))
        .sort((a, b) => a.nombre.localeCompare(b.nombre, "es")),
    [opciones.data],
  )

  if (!puedeVer) {
    return (
      <Box sx={PAGE_SHELL_SX}>
        <Alert severity="info">
          No tienes permiso para ver la bitácora. Solicita a un administrador el permiso «Ver bitácora».
        </Alert>
      </Box>
    )
  }

  return (
    <Box sx={PAGE_SHELL_SX}>
      <PageHeader
        titulo="Bitácora"
        descripcion="Las horas corresponden a la zona horaria de Monterrey."
        acciones={<BotonActualizar onActualizar={() => lista.refetch()} actualizando={lista.isFetching} />}
      />

      <Paper elevation={0} sx={{ ...CARD_SX, mb: 3 }}>
        <Typography variant="overline" sx={SECTION_LABEL_SX}>Filtros de búsqueda</Typography>
        <Grid container spacing={2} sx={{ mt: 0.5 }}>
          <Grid size={{ xs: 12, sm: 6, md: 2 }}>
            <TextField fullWidth size="small" type="date" label="Desde" value={filtros.desde}
              onChange={(evento) => cambiar("desde", evento.target.value)}
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: filtros.hasta || undefined } }}
              sx={{ bgcolor: COLOR.BLANCO }} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 2 }}>
            <TextField fullWidth size="small" type="date" label="Hasta" value={filtros.hasta}
              onChange={(evento) => cambiar("hasta", evento.target.value)}
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: filtros.desde || undefined } }}
              sx={{ bgcolor: COLOR.BLANCO }} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 2 }}>
            <TextField fullWidth select size="small" label="Usuario" value={filtros.usuario}
              onChange={(evento) => cambiar("usuario", evento.target.value)} sx={{ bgcolor: COLOR.BLANCO }}>
              <MenuItem value="">Todos</MenuItem>
              <MenuItem value="sin">Sin usuario</MenuItem>
              {(opciones.data?.usuarios ?? []).map((u) => (
                <MenuItem key={u.id} value={String(u.id)}>{u.name || u.user}</MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 2 }}>
            <TextField fullWidth select size="small" label="Módulo" value={filtros.archivo}
              onChange={(evento) => cambiar("archivo", evento.target.value)} sx={{ bgcolor: COLOR.BLANCO }}>
              <MenuItem value="">Todos</MenuItem>
              {modulos.map((m) => (
                <MenuItem key={m.archivo} value={m.archivo}>{m.nombre}</MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 2 }}>
            <TextField fullWidth select size="small" label="Resultado" value={filtros.resultado}
              onChange={(evento) => cambiar("resultado", evento.target.value)} sx={{ bgcolor: COLOR.BLANCO }}>
              <MenuItem value="">Todos</MenuItem>
              <MenuItem value="exito">Correctos</MenuItem>
              <MenuItem value="error">Con error</MenuItem>
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 2 }}>
            <TextField fullWidth size="small" placeholder="Buscar en datos…" value={texto}
              onChange={(evento) => setTexto(evento.target.value)} sx={{ bgcolor: COLOR.BLANCO }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ fontSize: 18, color: COLOR.APAGADO }} />
                    </InputAdornment>
                  ),
                },
              }} />
          </Grid>
        </Grid>
        <Button size="small" onClick={() => setAyuda((v) => !v)} aria-expanded={ayuda} sx={{ mt: 1.5 }}>
          ¿Qué significa cada resultado?
        </Button>
        {ayuda && (
          <Stack spacing={1} sx={{ mt: 1 }}>
            {SIGNIFICADO.map(({ valor, texto: significado }) => (
              <Box key={valor} sx={{ display: "flex", alignItems: "flex-start", gap: 1.5 }}>
                <Box sx={{ width: 110, flexShrink: 0 }}><Resultado valor={valor} /></Box>
                <Typography variant="body2" sx={CELL_SX}>{significado}</Typography>
              </Box>
            ))}
          </Stack>
        )}
      </Paper>

      <AvisoCarga error={lista.error} que="los registros" hayDatos={filas.length > 0} onReintentar={() => lista.refetch()} />

      <TableContainer component={Paper} elevation={0} sx={TABLE_CONTAINER_SX}>
        <Table size="small">
          <TableHead>
            <TableRow sx={HEADER_ROW_SX}>
              <TableCell sx={HEADER_CELL_SX}>Fecha</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Usuario</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Acción</TableCell>
              <TableCell sx={HEADER_CELL_SX}>App</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Resultado</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {lista.isLoading ? (
              <FilasEsqueleto columnas={5} filas={8} />
            ) : filas.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                  <Typography color={COLOR.APAGADO} variant="body2">{lista.isError ? SIN_DATOS : "No hay registros con estos filtros."}</Typography>
                </TableCell>
              </TableRow>
            ) : (
              filas.map((fila) => (
                <TableRow key={fila.id} hover onClick={() => setAbierto(fila.id)}
                  sx={{ cursor: "pointer", opacity: lista.isFetching ? 0.6 : 1 }}>
                  <TableCell sx={{ ...CELL_MUTED_SX, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
                    {horaLocal(fila.fecha_utc)}
                  </TableCell>
                  <TableCell sx={nombreDeUsuario(fila) ? CELL_STRONG_SX : { color: COLOR.APAGADO }}>
                    {nombreDeUsuario(fila) || "Sin usuario"}
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" sx={CELL_SX}>{accionDeFila(fila)}</Typography>
                    <Typography variant="caption" color={COLOR.APAGADO}>{moduloDe(fila.archivo)}</Typography>
                    {resultadoDe(fila) === RESULTADO.ERROR && (
                      <Typography variant="caption" sx={{ display: "block", color: COLOR.PELIGRO }}>
                        {explicarResultado(fila).motivo}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell sx={{ ...CELL_MUTED_SX, whiteSpace: "nowrap" }}>
                    {textoDeApp(fila)}
                  </TableCell>
                  <TableCell><Resultado valor={resultadoDe(fila)} /></TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Paginacion
        pagina={pagina}
        porPagina={porPagina}
        total={total}
        onPagina={setPagina}
        onPorPagina={(cuantas) => { setPorPagina(cuantas); setPagina(0) }}
      />

      <Detalle id={abierto} onCerrar={() => setAbierto(null)} />
    </Box>
  )
}
