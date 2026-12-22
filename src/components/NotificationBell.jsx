import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Popover } from "radix-ui";
import { BellIcon } from "@phosphor-icons/react/dist/csr/Bell";
import { BroomIcon } from "@phosphor-icons/react/dist/csr/Broom";
import { ChecksIcon } from "@phosphor-icons/react/dist/csr/Checks";
import { GearSixIcon } from "@phosphor-icons/react/dist/csr/GearSix";
import { XIcon } from "@phosphor-icons/react/dist/csr/X";
import {
  LocalShipping as LocalShippingIcon, Build as BuildIcon, LocalGasStation as LocalGasStationIcon,
  EventAvailable as EventAvailableIcon, Description as DescriptionIcon, FactCheck as FactCheckIcon,
  EventBusy as EventBusyIcon, HourglassTop as HourglassTopIcon, Summarize as SummarizeIcon,
  ChatBubbleOutline as ChatBubbleOutlineIcon, DeleteSweepOutlined as DeleteSweepOutlinedIcon,
  TaskAlt as TaskAltIcon,
} from './ui/iconos';
import { toast } from "react-toastify";
import { useAuthStore } from "../store/useAuthStore";
import { UNIDAD, obtenerAvisosDeInspecciones, obtenerSuscriptoresInspeccion } from "../services/mantenimiento";
import notiSound from "../assets/sounds/update.mp3";
import { sondear, EVENTO_NOTIFICACIONES_NUEVAS } from "../utils/sondeo";
import { useAvisosDerivados } from "../hooks/useAvisosDerivados";
import { guardarNomenclaturas, leerNomenclaturas } from "../utils/nomenclaturasGuardadas";
import { useViajesFiltrosStore } from "../store/useViajesFiltrosStore";
import { useAvisosStore } from "../store/useAvisosStore";
import {
  EVENTO_NOTIFICACIONES_LOCALES,
  guardarIds,
  leerIds,
  llaveLeidas as seenKey,
  llaveOcultas as hiddenKey,
} from "../utils/notificacionesLocales";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { Pestanas } from "./ui/pestanas";

const FILTROS = [{ id: 0, label: "All" }, { id: 1, label: "Unread" }, { id: 2, label: "Read" }];

const LISTA_MS = 5 * 60 * 1000;
const SUSCRIPTORES_MS = 5 * 60 * 1000;
const INSPECCIONES_MS = 60 * 1000;
const INSPECCIONES_OCULTA_MS = 2 * 60 * 1000;

const dateGroupLabel = (createdAt) => {
  const date = new Date(createdAt.replace(" ", "T"));
  const now = new Date();
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffDays = Math.round((startOfDay(now) - startOfDay(date)) / 86400000);

  if (diffDays === 0) return "Hoy";
  if (diffDays === 1) return "Ayer";
  return date.toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "2-digit" });
};

const relativeTime = (createdAt) => {
  const date = new Date(createdAt.replace(" ", "T"));
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.round(diffMs / 60000);

  if (diffMin < 1) return "Justo ahora";
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const diffHrs = Math.round(diffMin / 60);
  if (diffHrs < 24) return `Hace ${diffHrs} h`;
  return dateGroupLabel(createdAt);
};

const ASPECTO = {
  bl: { icono: LocalShippingIcon, fondo: "var(--c-e0e9fd)", color: "var(--blue-700)" },
  inspeccion: { icono: BuildIcon, fondo: "var(--orange-100)", color: "var(--orange-600)" },
  mantenimiento: { icono: BuildIcon, fondo: "var(--orange-100)", color: "var(--orange-600)" },
  diesel: { icono: LocalGasStationIcon, fondo: "var(--amber-100)", color: "var(--amber-700)" },
  programacion: { icono: EventAvailableIcon, fondo: "var(--green-100)", color: "var(--green-700)" },
  despacho: { icono: LocalShippingIcon, fondo: "var(--c-e0e9fd)", color: "var(--blue-700)" },
  documentos: { icono: DescriptionIcon, fondo: "var(--violet-100)", color: "var(--violet-700)" },
  safety: { icono: FactCheckIcon, fondo: "var(--teal-100)", color: "var(--teal-700)" },
  doc_vencido: { icono: EventBusyIcon, fondo: "var(--red-100)", color: "var(--red-700)" },
  doc_por_vencer: { icono: HourglassTopIcon, fondo: "var(--amber-100)", color: "var(--amber-700)" },
  doc_semanal: { icono: SummarizeIcon, fondo: "var(--surface-4)", color: "var(--fg-2)" },
  comentario: { icono: ChatBubbleOutlineIcon, fondo: "var(--sky-100)", color: "var(--sky-700)" },
  sin_diesel: { icono: LocalGasStationIcon, fondo: "var(--red-100)", color: "var(--red-700)" },
  solicitud_eliminacion: { icono: DeleteSweepOutlinedIcon, fondo: "var(--amber-50)", color: "var(--amber-700)" },
  solicitud_resuelta: { icono: TaskAltIcon, fondo: "var(--surface-3)", color: "var(--fg-2)" },
};

const nomenclaturaDe = (trip) => {
  const transnacional = trip.is_transnational === "1" && trip.transnational_number;
  const medio = transnacional ? `-${trip.transnational_number}T${trip.movement_number}` : "";
  return `${trip.trip_number}-${trip.country_code}${medio}-${trip.trip_year}`;
};

const NotificationBell = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [recibeInspecciones, setRecibeInspecciones] = useState(false);
  const apiHost = import.meta.env.VITE_API_HOST;
  const isAdmin = user?.tipo_usuario?.toLowerCase() === "admin";

  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [inspecciones, setInspecciones] = useState([]);
  const conocidas = useRef(null);
  const [nomenclaturas, setNomenclaturas] = useState(() => leerNomenclaturas());
  const pedidas = useRef(new Set(Object.keys(nomenclaturas)));
  const [seenIds, setSeenIds] = useState(() => leerIds(seenKey(user?.id)));
  const [ocultas, setOcultas] = useState(() => leerIds(hiddenKey(user?.id)));

  useEffect(() => {
    const releer = () => {
      setSeenIds(leerIds(seenKey(user?.id)));
      setOcultas(leerIds(hiddenKey(user?.id)));
    };
    window.addEventListener(EVENTO_NOTIFICACIONES_LOCALES, releer);
    return () => window.removeEventListener(EVENTO_NOTIFICACIONES_LOCALES, releer);
  }, [user?.id]);

  const fetchNotifications = async () => {
    if (!user?.id) return;
    try {
      const formData = new FormData();
      formData.append("op", "getAll");
      formData.append("user_id", user.id);
      formData.append("limit", 20);

      const res = await fetch(`${apiHost}/Notifications.php`, { method: "POST", body: formData });
      const data = await res.json();
      if (data.status === "success" && Array.isArray(data.notifications)) {
        setNotifications(data.notifications);
      }
    } catch (err) {
      console.error("[NotificationBell] Error al obtener notificaciones:", err);
    }
  };

  useEffect(() => {
    const detener = sondear(fetchNotifications, { visibleMs: LISTA_MS, ocultoMs: null });
    window.addEventListener(EVENTO_NOTIFICACIONES_NUEVAS, fetchNotifications);
    return () => {
      detener();
      window.removeEventListener(EVENTO_NOTIFICACIONES_NUEVAS, fetchNotifications);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id) {
      setRecibeInspecciones(false);
      return;
    }

    const consultar = async () => {
      try {
        const suscriptores = await obtenerSuscriptoresInspeccion();
        setRecibeInspecciones(suscriptores.some((s) => String(s.id) === String(user.id)));
      } catch (err) {
        console.error("[NotificationBell] Error al obtener suscriptores de inspecciones:", err);
      }
    };

    return sondear(consultar, { visibleMs: SUSCRIPTORES_MS, ocultoMs: null });
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id || !recibeInspecciones) {
      setInspecciones([]);
      return;
    }

    const consultar = async () => {
      try {
        const avisos = await obtenerAvisosDeInspecciones();
        if (conocidas.current) {
          const nuevas = avisos.filter((a) => !conocidas.current.has(a.id));
          nuevas.forEach((a) => toast.info(`Nueva inspección ${a.nomenclatura} · ${a.operador}`, { position: "top-right" }));
          if (nuevas.length > 0) new Audio(notiSound).play().catch(() => {});
        }
        conocidas.current = new Set(avisos.map((a) => a.id));
        setInspecciones(avisos);
      } catch (err) {
        console.error("[NotificationBell] Error al obtener inspecciones:", err);
      }
    };

    return sondear(consultar, { visibleMs: INSPECCIONES_MS, ocultoMs: INSPECCIONES_OCULTA_MS });
  }, [user?.id, recibeInspecciones]);

  const derivados = useAvisosDerivados({ recibeInspecciones });

  const todas = useMemo(
    () =>
      [...notifications, ...inspecciones, ...derivados]
        .filter((n) => !ocultas.has(n.id))
        .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))),
    [notifications, inspecciones, derivados, ocultas]
  );

  const presentar = (n) => {
    if (n.tipo === "inspeccion") {
      return {
        aspecto: ASPECTO.inspeccion,
        titulo: `Nueva inspección ${n.nomenclatura}`,
        subtitulo: `${n.lado === UNIDAD.CAJA ? "Caja" : "Camión"}${n.unidad ? ` ${n.unidad}` : ""} · ${n.operador}`,
        destino: { ruta: `/mantenimiento?pestana=inspecciones&lado=${n.lado}` },
      };
    }
    if (n.tipo) {
      return { aspecto: ASPECTO[n.tipo] || ASPECTO.bl, titulo: n.titulo, subtitulo: n.subtitulo, detalle: n.detalle, destino: n.destino };
    }
    return {
      aspecto: ASPECTO.bl,
      titulo: "BL Firmado",
      subtitulo: nomenclaturas[String(n.trip_id)] || "Viaje",
      destino: { ruta: `/edit-trip/${n.trip_id}` },
    };
  };

  const abrir = (n, destino) => {
    marcarLeida(n);
    handleClose();
    if (destino.pestanaViajes !== undefined) {
      useViajesFiltrosStore.getState().set({ tabValue: destino.pestanaViajes, page: 0 });
    }
    navigate(destino.ruta, destino.estado ? { state: destino.estado } : undefined);
  };

  useEffect(() => {
    const faltantes = [...new Set(notifications.map((n) => String(n.trip_id)))].filter(
      (id) => id && !pedidas.current.has(id)
    );
    if (faltantes.length === 0) return;
    faltantes.forEach((id) => pedidas.current.add(id));

    Promise.all(
      faltantes.map(async (id) => {
        try {
          const formData = new FormData();
          formData.append("op", "getById");
          formData.append("trip_id", id);
          const res = await fetch(`${apiHost}/new_tripsv2.php`, { method: "POST", body: formData });
          const data = await res.json();
          return data.status === "success" && data.trip ? [id, nomenclaturaDe(data.trip)] : null;
        } catch (err) {
          pedidas.current.delete(id);
          console.error("[NotificationBell] Error al obtener el viaje:", err);
          return null;
        }
      })
    ).then((pares) => {
      const nuevas = Object.fromEntries(pares.filter(Boolean));
      if (Object.keys(nuevas).length === 0) return;
      guardarNomenclaturas(nuevas);
      setNomenclaturas((prev) => ({ ...prev, ...nuevas }));
    });
  }, [notifications, apiHost]);

  const unreadCount = todas.filter((n) => !seenIds.has(n.id)).length;

  useEffect(() => {
    const presentadas = todas.map((n) => ({
      ...presentar(n),
      id: n.id,
      tipo: n.tipo || "bl",
      created_at: n.created_at,
      leida: seenIds.has(n.id),
    }));
    useAvisosStore.getState().publicar(presentadas, (aviso) => abrir(aviso, aviso.destino));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [todas, seenIds, nomenclaturas]);

  const cambiarAbierta = (abierta) => {
    setOpen(abierta);
    if (abierta) fetchNotifications();
  };

  const handleClose = () => {
    setOpen(false);
  };

  const marcarLeida = (n) => {
    const updated = new Set(seenIds);
    updated.add(n.id);
    setSeenIds(updated);
    guardarIds(seenKey(user?.id), updated);
  };

  const ocultar = (n) => {
    const updated = new Set(ocultas);
    updated.add(n.id);
    setOcultas(updated);
    guardarIds(hiddenKey(user?.id), updated);
  };

  const leidas = todas.filter((n) => seenIds.has(n.id));

  const marcarTodasLeidas = () => {
    const updated = new Set(seenIds);
    todas.forEach((n) => updated.add(n.id));
    setSeenIds(updated);
    guardarIds(seenKey(user?.id), updated);
  };

  const devolverOcultas = (ids) => {
    setOcultas((previas) => {
      const updated = new Set(previas);
      ids.forEach((id) => updated.delete(id));
      guardarIds(hiddenKey(user?.id), updated);
      return updated;
    });
  };

  const limpiarLeidas = () => {
    const ids = leidas.map((n) => n.id);
    if (ids.length === 0) return;
    const updated = new Set(ocultas);
    ids.forEach((id) => updated.add(id));
    setOcultas(updated);
    guardarIds(hiddenKey(user?.id), updated);
    toast(
      ({ closeToast }) => (
        <div className="flex items-center gap-3">
          <span className="flex-1 text-sm">
            {ids.length === 1 ? "Se quitó 1 notificación leída." : `Se quitaron ${ids.length} notificaciones leídas.`}
          </span>
          <Button
            size="sm"
            variant="contorno"
            onClick={() => {
              devolverOcultas(ids);
              closeToast();
            }}
          >
            Deshacer
          </Button>
        </div>
      ),
      { position: "bottom-right", autoClose: 6000 }
    );
  };

  const filtered = useMemo(() => {
    if (tab === 1) return todas.filter((n) => !seenIds.has(n.id));
    if (tab === 2) return todas.filter((n) => seenIds.has(n.id));
    return todas;
  }, [todas, seenIds, tab]);

  const groups = useMemo(() => {
    const order = [];
    const map = new Map();
    filtered.forEach((n) => {
      const group = dateGroupLabel(n.created_at);
      if (!map.has(group)) {
        map.set(group, []);
        order.push(group);
      }
      map.get(group).push(n);
    });
    return order.map((group) => ({ group, items: map.get(group) }));
  }, [filtered]);

  return (
    <Popover.Root open={open} onOpenChange={cambiarAbierta}>
      <Popover.Trigger asChild>
        <Button
          variant="discreto"
          size="icono"
          className="relative"
          aria-label={unreadCount > 0 ? `Notificaciones, ${unreadCount} sin leer` : "Notificaciones"}
        >
          <BellIcon />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 left-[19px] flex h-[17px] min-w-[17px] items-center justify-center rounded-[5px] bg-accion px-1 text-2xs font-semibold text-white tabular-nums ring-2 ring-surface">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </Button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={6}
          collisionPadding={12}
          aria-label="Notificaciones"
          className="z-[1400] flex max-h-[min(600px,var(--radix-popover-content-available-height))] w-[420px] animate-[aparecer-panel_.16s_var(--ease-salida)] flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-3 outline-none"
        >
          <div className="flex h-12 shrink-0 items-center justify-between pr-2 pl-4">
            <h2 className="text-base font-semibold text-fg">Notice Board</h2>
            <div className="flex items-center gap-1">
              {isAdmin && (
                <Button size="sm" variant="discreto" onClick={() => { handleClose(); navigate("/notifications-manager"); }}>
                  <GearSixIcon />Administrar
                </Button>
              )}
              <Popover.Close asChild>
                <Button size="icono-sm" variant="discreto" aria-label="Cerrar"><XIcon /></Button>
              </Popover.Close>
            </div>
          </div>

          <div className="shrink-0 border-b border-line px-4 pb-3">
            <Pestanas compacta etiqueta="Filtrar notificaciones" valor={tab} onCambio={setTab} opciones={FILTROS} />
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto pb-2">
            {groups.length === 0 && (
              <div className="flex flex-col items-center px-6 py-12 text-center">
                <BellIcon className="mb-2 size-6 text-fg-subtle" />
                <p className="text-sm font-semibold text-fg-2">{tab === 1 ? "Estás al día" : "No hay notificaciones"}</p>
              </div>
            )}

            {groups.map(({ group, items }) => (
              <section key={group}>
                <h3 className="px-4 pt-3 pb-1 text-xs font-semibold text-fg-subtle">{group}</h3>
                <ul className="list-none px-2">
                  {items.map((n) => {
                    const isUnread = !seenIds.has(n.id);
                    const { aspecto, titulo, subtitulo, detalle, destino } = presentar(n);
                    const Icono = aspecto.icono;
                    return (
                      <li key={n.id} className="group relative">
                        <button
                          type="button"
                          data-slot="aviso"
                          onClick={() => abrir(n, destino)}
                          className="flex w-full items-start gap-3 rounded-md px-2 py-2.5 text-left transition-colors duration-150 group-hover:bg-surface-3 focus-visible:ring-[3px] focus-visible:ring-anillo"
                        >
                          <Icono sx={{ fontSize: 20, color: aspecto.color, flexShrink: 0 }} />
                          <span className="min-w-0 flex-1">
                            <span className={cn("block text-sm", isUnread ? "font-semibold text-fg" : "font-medium text-fg-muted")}>{titulo}</span>
                            <span className="block truncate text-xs text-fg-subtle">{subtitulo}</span>
                            {detalle && <span className="block text-xs text-fg-subtle">{detalle}</span>}
                          </span>
                          <span className="flex shrink-0 items-center gap-2 pt-0.5 text-xs text-fg-subtle tabular-nums">
                            {relativeTime(n.created_at)}
                            <span className={cn("size-2 rounded-full", isUnread ? "bg-accion" : "bg-transparent")} />
                          </span>
                        </button>
                        <Button
                          size="icono-sm"
                          variant="contorno"
                          title="Quitar de la campana"
                          aria-label="Quitar de la campana"
                          onClick={() => ocultar(n)}
                          className="absolute right-1.5 bottom-1 size-6 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [&_svg]:size-3.5"
                        >
                          <XIcon />
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>

          {todas.length > 0 && (
            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-line p-2">
              <Button size="sm" variant="discreto" disabled={unreadCount === 0} onClick={marcarTodasLeidas}>
                <ChecksIcon />Marcar todo como leído
              </Button>
              <Button size="sm" variant="discreto" disabled={leidas.length === 0} onClick={limpiarLeidas}>
                <BroomIcon />Limpiar leídas{leidas.length > 0 ? ` (${leidas.length})` : ""}
              </Button>
            </div>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
};

export default NotificationBell;
