import { useEffect, useState } from "react"
import {
  Box,
  Button,
  ButtonBase,
  Card,
  CardActionArea,
  CardMedia,
  Chip,
  CircularProgress,
  Grid,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "../../../shared/ui/piezas"
import { urlSegura } from "../../../shared/security"
import {
  ArrowBack as ArrowBackIcon,
  DeleteOutline as DeleteOutlineIcon,
  DescriptionOutlined as DescriptionOutlinedIcon,
  AddPhotoAlternateOutlined as AddPhotoAlternateOutlinedIcon,
  Close as CloseIcon,
  Save as SaveIcon,
  SwapHoriz as SwapHorizIcon,
  Undo as UndoIcon,
} from "../../../shared/ui/iconos"
import { useNavigate, useParams } from "react-router-dom"

import { useQueryClient } from "@tanstack/react-query"

import {
  aplicarCambiosDeEvidencia,
  erroresDeRegistro,
  llaveRegistro,
  textoDeCambios,
  useEliminarRegistro,
  useGuardarRegistro,
  useRegistro,
  useTickets,
} from "../../../entities/expense"
import { GRUPOS_ARCHIVO, TAMANO_MAXIMO_BYTES, atributoAccept, pesoLegible } from "../../../shared/security"
import { useEvidenciasEditables } from "../model/useEvidenciasEditables"
import { API_BASE } from "../../../shared/config/env"
import { moneda } from "../../../shared/lib/formato"
import { marcaDeError } from "../../../shared/lib/primerError"
import { useRevision } from "../../../shared/lib/useRevision"
import {
  AvisoFaltan,
  BloqueEsqueleto,
  CARD_SX,
  CampoNumero,
  CHIP_SX,
  COLOR,
  DARK_BTN_SX,
  GHOST_BTN_SX,
  INPUT_SX,
  PAGE_SHELL_SX,
  PageHeader,
  SECTION_LABEL_SX,
  notify,
} from "../../../shared/ui"
import { mensajeDeError } from '../../../shared/api'

const BOTON_BORRAR_SX = {
  ...GHOST_BTN_SX,
  color: COLOR.PELIGRO,
  borderColor: COLOR.PELIGRO_BORDE,
  "&:hover": { bgcolor: COLOR.PELIGRO_FONDO, borderColor: COLOR.PELIGRO_BORDE },
}

const CHIP_NEUTRO_SX = { ...CHIP_SX, bgcolor: COLOR.LIENZO, color: COLOR.TEXTO_SUAVE, border: `1px solid ${COLOR.BORDE}` }

/**
 * Una tarjeta del editor, con su etiqueta arriba.
 *
 * @param {object} props Propiedades del componente.
 * @param {string} props.titulo La etiqueta.
 * @param {object} [props.extra] Lo que va a la derecha de la etiqueta.
 * @param {object} props.children El contenido.
 * @returns {object} La tarjeta.
 */
function Tarjeta({ titulo, extra, children }) {
  return (
    <Paper elevation={0} sx={{ ...CARD_SX, height: "100%" }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Typography variant="overline" sx={SECTION_LABEL_SX}>{titulo}</Typography>
        {extra}
      </Stack>
      {children}
    </Paper>
  )
}

/**
 * La franja de arriba: los datos del registro que no se editan, la fecha y el total.
 *
 * @param {object} props Propiedades del componente.
 * @param {Array.<{etiqueta: string, valor: string, destacado: boolean}>} props.datos Lo que se enseña.
 * @returns {object} La franja.
 */
function Resumen({ datos }) {
  return (
    <Paper elevation={0} sx={{ ...CARD_SX, mb: 3 }}>
      <Grid container spacing={2}>
        {datos.map(({ etiqueta, valor, destacado }) => (
          <Grid key={etiqueta} size={{ xs: 6, md: 12 / datos.length }}>
            <Typography variant="caption" sx={{ ...SECTION_LABEL_SX, display: "block" }}>
              {etiqueta}
            </Typography>
            <Typography
              variant={destacado ? "h6" : "body1"}
              fontWeight={destacado ? 600 : 600}
              color={destacado ? COLOR.TINTA : COLOR.TEXTO}
              sx={{ mt: 0.25, fontVariantNumeric: "tabular-nums" }}
            >
              {valor || "—"}
            </Typography>
          </Grid>
        ))}
      </Grid>
    </Paper>
  )
}

const ES_IMAGEN = /\.(jpe?g|png|webp|gif)$/i

const ACEPTA = atributoAccept(GRUPOS_ARCHIVO.DOCUMENTO)

const MINIATURA_SX = { height: 120, bgcolor: COLOR.LIENZO }

/**
 * La vista de un archivo: la imagen, o un aviso de PDF que abre el archivo.
 *
 * @param {object} props Propiedades del componente.
 * @param {string} props.url Dónde está el archivo (del servidor o del navegador).
 * @param {boolean} props.esImagen Si se puede enseñar como imagen.
 * @param {string} props.alt Texto alternativo.
 * @returns {object} La miniatura.
 */
function Miniatura({ url, esImagen, alt }) {
  return (
    <CardActionArea href={urlSegura(url)} target="_blank" rel="noopener noreferrer">
      {esImagen ? (
        <CardMedia component="img" height="120" image={url} alt={alt} sx={{ objectFit: "cover" }} />
      ) : (
        <Stack alignItems="center" justifyContent="center" spacing={0.5} sx={MINIATURA_SX}>
          <DescriptionOutlinedIcon sx={{ fontSize: 34, color: COLOR.PELIGRO }} />
          <Typography variant="caption" fontWeight={600} color={COLOR.TEXTO_SUAVE}>
            Ver archivo
          </Typography>
        </Stack>
      )}
    </CardActionArea>
  )
}

/**
 * La franja de abajo de cada tarjeta de la galería.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.children Lo que lleva.
 * @param {string} [props.tono] `nuevo`, `quitado` o normal.
 * @returns {object} La franja.
 */
function Pie({ children, tono }) {
  const fondo = tono === "nuevo" ? COLOR.EXITO_FONDO : tono === "quitado" ? COLOR.PELIGRO_FONDO : COLOR.BLANCO
  return (
    <Stack
      direction="row"
      alignItems="center"
      justifyContent="space-between"
      spacing={0.5}
      sx={{ px: 1, py: 0.5, borderTop: `1px solid ${COLOR.BORDE}`, bgcolor: fondo }}
    >
      {children}
    </Stack>
  )
}

/**
 * Un control que abre el selector de archivos.
 *
 * @param {object} props Propiedades del componente.
 * @param {string} props.titulo Qué hace.
 * @param {object} props.icono El ícono.
 * @param {Function} props.onArchivos Recibe los archivos elegidos.
 * @param {boolean} [props.multiple] Si se pueden elegir varios.
 * @param {boolean} [props.grande] Si es la tarjeta de «Agregar» en vez de un ícono.
 * @returns {object} El control.
 */
function ElegirArchivos({ titulo, icono, onArchivos, multiple = false, grande = false }) {
  const entrada = (
    <input
      hidden
      type="file"
      accept={ACEPTA}
      multiple={multiple}
      onChange={(e) => {
        onArchivos([...e.target.files])
        e.target.value = ""
      }}
    />
  )
  if (!grande) {
    return (
      <Tooltip title={titulo}>
        <IconButton component="label" size="small" aria-label={titulo} sx={{ color: COLOR.TEXTO }}>
          {icono}
          {entrada}
        </IconButton>
      </Tooltip>
    )
  }
  return (
    <ButtonBase
      component="label"
      sx={{
        width: "100%",
        height: "100%",
        minHeight: 158,
        borderRadius: 2,
        border: `1.5px dashed ${COLOR.BORDE_FUERTE}`,
        bgcolor: COLOR.LIENZO,
        display: "flex",
        flexDirection: "column",
        gap: 0.75,
        color: COLOR.TEXTO_SUAVE,
        "&:hover": { borderColor: COLOR.ENLACE, bgcolor: COLOR.RELLENO },
      }}
    >
      {icono}
      <Typography variant="caption" fontWeight={600}>{titulo}</Typography>
      <Typography variant="caption" color={COLOR.TENUE} sx={{ px: 1, textAlign: "center", lineHeight: 1.2 }}>
        JPG, PNG o PDF · hasta {pesoLegible(TAMANO_MAXIMO_BYTES)}
      </Typography>
      {entrada}
    </ButtonBase>
  )
}

/**
 * La galería de tickets de un registro, editable: cada ticket se puede quitar o
 * reemplazar y se pueden agregar más. Nada se manda hasta que se guarda el registro.
 *
 * @param {object} props Propiedades del componente (las de `useEvidenciasEditables().galeria`).
 * @param {Array} props.tickets Los tickets del registro.
 * @param {Set.<string>} props.quitados Ids marcados para quitar.
 * @param {Array.<object>} props.nuevos Archivos por subir, con su vista previa.
 * @param {Function} props.onQuitar Marca un ticket para quitar.
 * @param {Function} props.onRestaurar Deshace quitar o reemplazar.
 * @param {Function} props.onReemplazar Cambia un ticket por un archivo nuevo.
 * @param {Function} props.onAgregar Agrega archivos.
 * @param {Function} props.onDescartarNuevo Descarta un archivo nuevo.
 * @param {boolean} props.cargando Si se están pidiendo los tickets.
 * @returns {object} La galería renderizada.
 */
function Tickets({ tickets = [], quitados, nuevos, onQuitar, onRestaurar, onReemplazar, onAgregar, onDescartarNuevo, cargando }) {
  if (cargando) {
    return (
      <Stack alignItems="center" sx={{ py: 4 }}>
        <CircularProgress size={24} />
      </Stack>
    )
  }

  const reemplazos = new Set(nuevos.filter((n) => n.reemplazaA).map((n) => n.reemplazaA))

  return (
    <>
      <Grid container spacing={1.5}>
        {tickets.map((ticket) => {
          const id = String(ticket.id)
          const quitado = quitados.has(id)
          return (
            <Grid size={{ xs: 6, sm: 4 }} key={id}>
              <Card variant="outlined" sx={{ borderRadius: 2, borderColor: quitado ? COLOR.PELIGRO_BORDE : COLOR.BORDE, overflow: "hidden" }}>
                <Box sx={{ opacity: quitado ? 0.35 : 1, filter: quitado ? "grayscale(1)" : "none" }}>
                  <Miniatura url={`${API_BASE}/${ticket.url_pdf}`} esImagen={ES_IMAGEN.test(ticket.url_pdf ?? "")} alt={`Ticket ${id}`} />
                </Box>
                {quitado ? (
                  <Pie tono="quitado">
                    <Typography variant="caption" fontWeight={600} color={COLOR.PELIGRO} noWrap>
                      {reemplazos.has(id) ? "Se reemplaza" : "Se quitará"}
                    </Typography>
                    <Tooltip title="Deshacer">
                      <IconButton size="small" onClick={() => onRestaurar(id)} aria-label="Deshacer">
                        <UndoIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Pie>
                ) : (
                  <Pie>
                    <ElegirArchivos titulo="Reemplazar" icono={<SwapHorizIcon fontSize="small" />} onArchivos={(archivos) => onReemplazar(id, archivos)} />
                    <Tooltip title="Quitar">
                      <IconButton size="small" onClick={() => onQuitar(id)} aria-label="Quitar" sx={{ color: COLOR.PELIGRO }}>
                        <CloseIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Pie>
                )}
              </Card>
            </Grid>
          )
        })}
        {nuevos.map((nuevo) => (
          <Grid size={{ xs: 6, sm: 4 }} key={nuevo.clave}>
            <Card variant="outlined" sx={{ borderRadius: 2, borderColor: COLOR.EXITO_BORDE, overflow: "hidden" }}>
              <Miniatura url={nuevo.vista} esImagen={nuevo.ext !== "pdf"} alt={nuevo.archivo.name} />
              <Pie tono="nuevo">
                <Typography variant="caption" fontWeight={600} color={COLOR.EXITO} noWrap title={nuevo.archivo.name}>
                  {nuevo.reemplazaA ? "Reemplazo" : "Nuevo"}
                </Typography>
                <Tooltip title="Descartar">
                  <IconButton size="small" onClick={() => onDescartarNuevo(nuevo.clave)} aria-label="Descartar">
                    <CloseIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Pie>
            </Card>
          </Grid>
        ))}
        <Grid size={{ xs: 6, sm: 4 }}>
          <ElegirArchivos grande multiple titulo="Agregar archivos" icono={<AddPhotoAlternateOutlinedIcon />} onArchivos={onAgregar} />
        </Grid>
      </Grid>
      {(quitados.size > 0 || nuevos.length > 0) && (
        <Typography variant="caption" color={COLOR.AVISO} sx={{ display: "block", mt: 1.5 }}>
          Los cambios en la evidencia se aplican al guardar.
        </Typography>
      )}
    </>
  )
}

/**
 * Edición de un gasto o de una carga de diesel, con sus tickets.
 *
 * Los campos los declara el descriptor del tipo. Los de solo lectura —viaje y
 * conductor— se enseñan para saber de qué registro se trata, pero no se mandan
 * al guardar: no son editables desde aquí.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.descriptor El descriptor del tipo de registro.
 * @returns {object} La pantalla renderizada.
 */
export function EditorRegistro({ descriptor }) {
  const { id, trip_id: tripId } = useParams()
  const navigate = useNavigate()
  const [formulario, setFormulario] = useState(null)

  const { data: registro, isLoading, error } = useRegistro(descriptor.clave, id, tripId)
  const { data: tickets = [], isLoading: cargandoTickets } = useTickets(descriptor.clave, id, tripId)
  const guardar = useGuardarRegistro(descriptor.clave)
  const eliminar = useEliminarRegistro(descriptor.clave)
  const evidencias = useEvidenciasEditables(tickets)
  const cliente = useQueryClient()

  useEffect(() => {
    if (registro) setFormulario(registro)
  }, [registro])

  const volver = () => navigate(descriptor.rutas.detalle(tripId))

  const fijos = descriptor.campos.filter((campo) => campo.soloLectura)
  const editables = descriptor.campos.filter((campo) => !campo.soloLectura)
  const { contenedor, errores, faltan, hayErrores } = useRevision(erroresDeRegistro(editables, formulario))

  const guardarCambios = async () => {
    if (hayErrores()) return

    try {
      await guardar.mutateAsync({
        registro: {
          id,
          trip_id: tripId,
          ...Object.fromEntries(editables.map((campo) => [campo.clave, formulario[campo.clave]])),
        },
      })
    } catch (fallo) {
      notify.error(fallo)
      return
    }

    const { plan } = evidencias
    if (plan.hayCambios) {
      try {
        await aplicarCambiosDeEvidencia({ tipo: descriptor.clave, id, tripId, plan })
      } catch (fallo) {
        await notify.aviso(
          `Los datos se guardaron, pero hubo un problema con ${textoDeCambios(plan)}: ${mensajeDeError(fallo)} Revisa la evidencia que quedó.`,
          "Evidencia incompleta",
        )
        evidencias.reiniciar()
        cliente.invalidateQueries({ queryKey: [...llaveRegistro(descriptor.clave, id), "tickets"] })
        return
      }
      cliente.invalidateQueries({ queryKey: [...llaveRegistro(descriptor.clave, id), "tickets"] })
    }

    await notify.exito("Cambios guardados")
    volver()
  }

  const borrar = async () => {
    const confirmado = await notify.confirmar({
      titulo: descriptor.etiquetas.confirmarBorrado,
      mensaje: "Esta acción no se puede deshacer.",
      confirmar: "Eliminar",
    })
    if (!confirmado) return

    try {
      await eliminar.mutateAsync({ id, tripId })
      await notify.exito("Registro eliminado.")
      volver()
    } catch (fallo) {
      notify.error(fallo)
    }
  }

  if (isLoading || !formulario) {
    return (
      <Box sx={{ ...PAGE_SHELL_SX, display: "flex", justifyContent: "center", alignItems: "center" }}>
        {error ? (
          <Stack alignItems="center" spacing={2}>
            <Typography color="text.secondary">{mensajeDeError(error)}</Typography>
            <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={volver}>
              Volver
            </Button>
          </Stack>
        ) : (
          <BloqueEsqueleto alto={260} />
        )}
      </Box>
    )
  }

  return (
    <Box sx={PAGE_SHELL_SX} ref={contenedor}>
      <PageHeader
        titulo={descriptor.tituloEditor}
        descripcion={descriptor.descripcionEditor}
        acciones={
          <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap alignItems="center">
            <AvisoFaltan total={faltan} />
            <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={volver} sx={GHOST_BTN_SX}>
              Cancelar
            </Button>
            <Button
              variant="outlined"
              startIcon={<DeleteOutlineIcon />}
              onClick={borrar}
              disabled={eliminar.isPending}
              sx={BOTON_BORRAR_SX}
            >
              Eliminar
            </Button>
            <Button
              variant="contained"
              startIcon={<SaveIcon />}
              onClick={guardarCambios}
              disabled={guardar.isPending}
              sx={DARK_BTN_SX}
            >
              Guardar cambios
            </Button>
          </Stack>
        }
      />

      <Resumen
        datos={[
          ...fijos.map((campo) => ({ etiqueta: campo.etiqueta, valor: formulario[campo.clave] })),
          { etiqueta: "Fecha", valor: formulario.fecha },
          { etiqueta: "Total", valor: formulario.monto !== "" && formulario.monto != null ? moneda(formulario.monto) : "", destacado: true },
        ]}
      />

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Tarjeta titulo={`Detalles · ${descriptor.etiquetas.singular}`}>
            <Grid container spacing={2}>
              {editables.map((campo) => {
                const comunes = {
                  label: campo.etiqueta,
                  value: formulario[campo.clave] ?? "",
                  placeholder: campo.ayuda,
                  InputProps: {
                    sx: INPUT_SX,
                    startAdornment: campo.prefijo ? <InputAdornment position="start">{campo.prefijo}</InputAdornment> : undefined,
                    endAdornment: campo.sufijo ? <InputAdornment position="end">{campo.sufijo}</InputAdornment> : undefined,
                  },
                }
                const cambiar = (valor) => setFormulario((previo) => ({ ...previo, [campo.clave]: valor }))
                const error = errores?.campos[campo.clave]
                return (
                  <Grid size={{ xs: 12, sm: campo.ancho ?? 12 }} key={campo.clave}>
                    {campo.tipo === "number" ? (
                      <CampoNumero {...comunes} decimales={campo.decimales} onChange={cambiar} error={error} />
                    ) : (
                      <TextField {...comunes} type={campo.tipo ?? "text"} fullWidth size="small" onChange={(e) => cambiar(e.target.value)} {...marcaDeError(error)} />
                    )}
                  </Grid>
                )
              })}
            </Grid>
          </Tarjeta>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Tarjeta
            titulo="Tickets y evidencia"
            extra={
              cargandoTickets ? null : (
                <Chip
                  size="small"
                  label={`${evidencias.plan.quedan} ${evidencias.plan.quedan === 1 ? "archivo" : "archivos"}`}
                  sx={CHIP_NEUTRO_SX}
                />
              )
            }
          >
            <Tickets {...evidencias.galeria} cargando={cargandoTickets} />
          </Tarjeta>
        </Grid>
      </Grid>
    </Box>
  )
}
