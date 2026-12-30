import { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Popover } from "radix-ui"
import { conservarFoco } from "../../../shared/lib/foco"
import { BellIcon } from "@phosphor-icons/react/dist/csr/Bell"
import { BroomIcon } from "@phosphor-icons/react/dist/csr/Broom"
import { ChecksIcon } from "@phosphor-icons/react/dist/csr/Checks"
import { GearSixIcon } from "@phosphor-icons/react/dist/csr/GearSix"
import { XIcon } from "@phosphor-icons/react/dist/csr/X"
import {
  Build as BuildIcon,
  ChatBubbleOutline as ChatBubbleOutlineIcon,
  DeleteSweepOutlined as DeleteSweepOutlinedIcon,
  Description as DescriptionIcon,
  EventAvailable as EventAvailableIcon,
  EventBusy as EventBusyIcon,
  FactCheck as FactCheckIcon,
  HourglassTop as HourglassTopIcon,
  LocalGasStation as LocalGasStationIcon,
  LocalShipping as LocalShippingIcon,
  Summarize as SummarizeIcon,
  TaskAlt as TaskAltIcon,
} from "../../../shared/ui/iconos"

import { UNIDAD } from "../../../entities/maintenance-point"
import { TIPO_AVISO, tiempoRelativo } from "../../../entities/notification"
import { useViajesFiltrosStore } from "../../../entities/trip"
import { COLOR, TINTE } from "../../../shared/ui"
import { cn } from "../../../shared/ui/clases"
import { Boton } from "../../../shared/ui/controles/boton"
import { PestanasLinea } from "../../../shared/ui/controles/pestanasLinea"
import { FILTRO_CAMPANA, useCampanaNotificaciones } from "../model/useCampanaNotificaciones"
import { useAvisosPublicados } from "../model/avisosPublicados"

const DESHACER_MS = 6000

const PESTANAS = [
  { id: FILTRO_CAMPANA.TODAS, label: "Todas" },
  { id: FILTRO_CAMPANA.NO_LEIDAS, label: "Sin leer" },
  { id: FILTRO_CAMPANA.LEIDAS, label: "Leídas" },
]

const ASPECTO_BL = { icono: LocalShippingIcon, fondo: COLOR.INFO_FONDO, texto: COLOR.INFO }
const ASPECTO_TALLER = { icono: BuildIcon, fondo: TINTE.NARANJA.fondo, texto: TINTE.NARANJA.texto }

const ASPECTO_POR_TIPO = {
  inspeccion: ASPECTO_TALLER,
  [TIPO_AVISO.MANTENIMIENTO]: ASPECTO_TALLER,
  [TIPO_AVISO.DIESEL]: { icono: LocalGasStationIcon, fondo: TINTE.AMBAR.fondo, texto: TINTE.AMBAR.texto },
  [TIPO_AVISO.PROGRAMACION]: { icono: EventAvailableIcon, fondo: TINTE.TEAL.fondo, texto: TINTE.TEAL.texto },
  [TIPO_AVISO.DESPACHO]: ASPECTO_BL,
  [TIPO_AVISO.SAFETY]: { icono: FactCheckIcon, fondo: TINTE.INDIGO.fondo, texto: TINTE.INDIGO.texto },
  [TIPO_AVISO.DOCUMENTOS]: { icono: DescriptionIcon, fondo: TINTE.VIOLETA.fondo, texto: TINTE.VIOLETA.texto },
  [TIPO_AVISO.DOC_POR_VENCER]: { icono: HourglassTopIcon, fondo: TINTE.AMBAR.fondo, texto: TINTE.AMBAR.texto },
  [TIPO_AVISO.DOC_VENCIDO]: { icono: EventBusyIcon, fondo: COLOR.PELIGRO_FONDO, texto: COLOR.PELIGRO },
  [TIPO_AVISO.DOC_SEMANAL]: { icono: SummarizeIcon, fondo: COLOR.RELLENO, texto: COLOR.TEXTO },
  [TIPO_AVISO.COMENTARIO]: { icono: ChatBubbleOutlineIcon, fondo: COLOR.INFO_FONDO, texto: COLOR.INFO },
  [TIPO_AVISO.SIN_DIESEL]: { icono: LocalGasStationIcon, fondo: COLOR.PELIGRO_FONDO, texto: COLOR.PELIGRO },
  [TIPO_AVISO.SOLICITUD_ELIMINACION]: { icono: DeleteSweepOutlinedIcon, fondo: TINTE.AMBAR.fondo, texto: TINTE.AMBAR.texto },
  [TIPO_AVISO.SOLICITUD_RESUELTA]: { icono: TaskAltIcon, fondo: COLOR.RELLENO, texto: COLOR.TEXTO },
}

/**
 * Lo que un renglón de la campana enseña y a dónde lleva, según el tipo de aviso.
 *
 * Los BL firmados vienen del servidor sin tipo; las inspecciones traen sus
 * propios campos; el resto de avisos ya llega con título, subtítulo y destino.
 *
 * @param {object} notificacion La notificación o el aviso.
 * @param {string} viaje La nomenclatura del viaje, para los BL.
 * @returns {{aspecto: object, titulo: string, subtitulo: string, detalle: (string|undefined), destino: (object|null)}} La presentación.
 */
function presentarAviso(notificacion, viaje) {
  if (notificacion.tipo === "inspeccion") {
    return {
      aspecto: ASPECTO_TALLER,
      titulo: `Nueva inspección ${notificacion.nomenclatura}`,
      subtitulo: `${notificacion.lado === UNIDAD.CAJA ? "Caja" : "Camión"}${notificacion.unidad ? ` ${notificacion.unidad}` : ""} · ${notificacion.operador}`,
      destino: { ruta: `/mantenimiento?pestana=inspecciones&lado=${notificacion.lado}` },
    }
  }

  if (notificacion.tipo) {
    return {
      aspecto: ASPECTO_POR_TIPO[notificacion.tipo] ?? ASPECTO_BL,
      titulo: notificacion.titulo,
      subtitulo: notificacion.subtitulo,
      detalle: notificacion.detalle,
      destino: notificacion.destino ?? null,
    }
  }

  return {
    aspecto: ASPECTO_BL,
    titulo: "BL firmado",
    subtitulo: viaje,
    destino: notificacion.trip_id ? { ruta: `/edit-trip/${notificacion.trip_id}` } : null,
  }
}

/**
 * Una notificación dentro del panel.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.notificacion La notificación a mostrar.
 * @param {string} props.viaje La nomenclatura del viaje, o el mensaje si no es de un viaje.
 * @param {boolean} props.leida Si la persona ya la vio.
 * @param {Function} props.onAbrir Qué hacer al tocarla; recibe el destino del aviso.
 * @param {Function} props.onQuitar Qué hacer al tocar la ✕: quitarla de la campana.
 * @returns {object} El renglón renderizado.
 */
function Renglon({ notificacion, viaje, leida, onAbrir, onQuitar }) {
  const { aspecto, titulo, subtitulo, detalle, destino } = presentarAviso(notificacion, viaje)
  const Icono = aspecto.icono

  return (
    <li className="group relative">
      <button
        type="button"
        data-slot="aviso"
        onClick={() => onAbrir(destino)}
        className="flex w-full items-start gap-3 rounded-md px-2 py-2.5 text-left transition-colors duration-150 group-hover:bg-surface-3 focus-visible:ring-[3px] focus-visible:ring-anillo"
      >
        <Icono sx={{ fontSize: 20, color: aspecto.texto, flexShrink: 0 }} />
        <span className="min-w-0 flex-1">
          <span className={cn("block text-sm", leida ? "font-medium text-fg-muted" : "font-semibold text-fg")}>{titulo}</span>
          <span className="block truncate text-xs text-fg-subtle">{subtitulo}</span>
          {detalle && <span className="block text-xs text-fg-subtle">{detalle}</span>}
        </span>
        <span className="flex shrink-0 items-center gap-2 pt-0.5 text-xs text-fg-subtle">
          {tiempoRelativo(notificacion.created_at)}
          <span className={cn("size-2 rounded-full", leida ? "bg-transparent" : "bg-accion")} />
        </span>
      </button>
      <Boton
        size="icono-sm"
        variant="contorno"
        title="Quitar de la campana"
        aria-label="Quitar de la campana"
        onClick={onQuitar}
        className="absolute right-1.5 bottom-1 size-6 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [&_svg]:size-3.5"
      >
        <XIcon />
      </Boton>
    </li>
  )
}

/**
 * La campana de notificaciones del encabezado.
 *
 * Enseña lo que ya trae la consulta de notificaciones —la misma que usa el
 * aviso emergente— agrupado por día, con el contador de lo que falta por leer.
 * Solo da por leída la notificación que se abre con un clic.
 *
 * @returns {object} La campana renderizada.
 */
export function CampanaNotificaciones() {
  const navigate = useNavigate()
  const [abierta, setAbierta] = useState(false)
  const {
    notificaciones, grupos, sinLeer, leidas, filtro, setFiltro, estaLeida, viajeDe, marcarLeida, ocultar,
    marcarTodasLeidas, limpiarLeidas, devolverOcultas, puedeAdministrar, refrescar,
  } = useCampanaNotificaciones()
  const [limpiadas, setLimpiadas] = useState(null)
  const temporizador = useRef(null)

  useEffect(() => () => clearTimeout(temporizador.current), [])

  const limpiar = () => {
    const ids = limpiarLeidas()
    if (ids.length === 0) return
    setLimpiadas(ids)
    clearTimeout(temporizador.current)
    temporizador.current = setTimeout(() => setLimpiadas(null), DESHACER_MS)
  }

  const deshacer = () => {
    devolverOcultas(limpiadas)
    setLimpiadas(null)
    clearTimeout(temporizador.current)
  }

  const irADestino = (destino) => {
    if (destino.pestanaViajes !== undefined) {
      useViajesFiltrosStore.getState().set({ tabValue: destino.pestanaViajes, page: 0 })
    }
    navigate(destino.ruta)
  }

  useEffect(() => {
    const presentadas = notificaciones.map((notificacion) => ({
      ...presentarAviso(notificacion, viajeDe(notificacion)),
      id: notificacion.id,
      tipo: notificacion.tipo || "bl",
      created_at: notificacion.created_at,
      leida: estaLeida(notificacion),
    }))
    useAvisosPublicados.getState().publicar(presentadas, (aviso) => {
      marcarLeida(aviso)
      if (aviso.destino) irADestino(aviso.destino)
    }, marcarTodasLeidas)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notificaciones, estaLeida, viajeDe, marcarLeida, marcarTodasLeidas])

  const cerrar = () => setAbierta(false)

  const cambiarAbierta = (nueva) => {
    setAbierta(nueva)
    if (nueva) refrescar()
  }

  return (
    <Popover.Root open={abierta} onOpenChange={cambiarAbierta}>
      <Popover.Trigger asChild>
        <Boton
          variant="discreto"
          size="icono"
          className="relative"
          aria-label={sinLeer > 0 ? `Notificaciones, ${sinLeer} sin leer` : "Notificaciones"}
        >
          <BellIcon />
          {sinLeer > 0 && (
            <span key={sinLeer} className="brota absolute -top-0.5 left-[19px] flex h-[17px] min-w-[17px] items-center justify-center rounded-[5px] bg-accion px-1 text-2xs font-semibold text-white ring-2 ring-surface">
              {sinLeer > 99 ? "99+" : sinLeer}
            </span>
          )}
        </Boton>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          onCloseAutoFocus={conservarFoco}
          align="end"
          sideOffset={6}
          collisionPadding={12}
          aria-label="Notificaciones"
          className="z-[1400] flex max-h-[min(600px,var(--radix-popover-content-available-height))] w-[420px] origin-(--radix-popover-content-transform-origin) panel-suave flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-3 outline-none"
        >
          <div className="flex h-12 shrink-0 items-center justify-between pr-2 pl-4">
            <h2 className="text-base font-semibold text-fg">Notificaciones</h2>
            <div className="flex items-center gap-1">
              {puedeAdministrar && (
                <Boton size="sm" variant="discreto" onClick={() => { cerrar(); navigate("/notifications-manager") }}>
                  <GearSixIcon />Administrar
                </Boton>
              )}
              <Popover.Close asChild>
                <Boton size="icono-sm" variant="discreto" aria-label="Cerrar"><XIcon /></Boton>
              </Popover.Close>
            </div>
          </div>

          <div className="shrink-0 border-b border-line px-4 pb-3">
            <PestanasLinea compacta etiqueta="Filtrar notificaciones" valor={filtro} onCambio={setFiltro} opciones={PESTANAS} />
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto pb-2">
            {grupos.length === 0 && (
              <div className="flex flex-col items-center px-6 py-12 text-center">
                <BellIcon className="mb-2 size-6 text-fg-subtle" />
                <p className="text-sm font-semibold text-fg-2">
                  {filtro === FILTRO_CAMPANA.NO_LEIDAS ? "Estás al día" : "No hay notificaciones"}
                </p>
              </div>
            )}

            {grupos.map(({ etiqueta, notificaciones: delGrupo }) => (
              <section key={etiqueta}>
                <h3 className="px-4 pt-3 pb-1 text-xs font-semibold text-fg-subtle">{etiqueta}</h3>
                <ul className="list-none px-2">
                  {delGrupo.map((notificacion) => (
                    <Renglon
                      key={notificacion.id}
                      notificacion={notificacion}
                      viaje={viajeDe(notificacion)}
                      leida={estaLeida(notificacion)}
                      onQuitar={() => ocultar(notificacion)}
                      onAbrir={(destino) => {
                        marcarLeida(notificacion)
                        cerrar()
                        if (destino) irADestino(destino)
                      }}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>

          {(notificaciones.length > 0 || limpiadas) && (
            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-line p-2">
              {limpiadas ? (
                <>
                  <p className="pl-2 text-sm text-fg-muted" role="status">
                    {limpiadas.length === 1 ? "1 notificación eliminada." : `${limpiadas.length} notificaciones eliminadas.`}
                  </p>
                  <Boton size="sm" variant="discreto" onClick={deshacer}>Deshacer</Boton>
                </>
              ) : (
                <>
                  <Boton size="sm" variant="discreto" disabled={sinLeer === 0} onClick={marcarTodasLeidas}>
                    <ChecksIcon />Marcar todo como leído
                  </Boton>
                  <Boton size="sm" variant="discreto" disabled={leidas === 0} onClick={limpiar}>
                    <BroomIcon />Limpiar leídas{leidas > 0 ? ` (${leidas})` : ""}
                  </Boton>
                </>
              )}
            </div>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
