import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  IconButton,
  Badge,
  Popover,
  Box,
  Typography,
  List,
  ListItemButton,
  ListItemAvatar,
  ListItemText,
  Avatar,
  Divider,
  Button,
  Tabs,
  Tab,
  IconButton as CloseButton,
} from "@mui/material";
import NotificationsNoneIcon from "@mui/icons-material/NotificationsNone";
import CloseIcon from "@mui/icons-material/Close";
import SettingsIcon from "@mui/icons-material/Settings";
import LocalShippingIcon from "@mui/icons-material/LocalShipping";
import BuildIcon from "@mui/icons-material/Build";
import LocalGasStationIcon from "@mui/icons-material/LocalGasStation";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import DescriptionIcon from "@mui/icons-material/Description";
import FactCheckIcon from "@mui/icons-material/FactCheck";
import EventBusyIcon from "@mui/icons-material/EventBusy";
import HourglassTopIcon from "@mui/icons-material/HourglassTop";
import SummarizeIcon from "@mui/icons-material/Summarize";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";
import DeleteSweepOutlinedIcon from "@mui/icons-material/DeleteSweepOutlined";
import TaskAltIcon from "@mui/icons-material/TaskAlt";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import ClearAllIcon from "@mui/icons-material/ClearAll";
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
  bl: { icono: LocalShippingIcon, fondo: "#e0e9fd", color: "#1d4ed8" },
  inspeccion: { icono: BuildIcon, fondo: "#ffedd5", color: "#ea580c" },
  mantenimiento: { icono: BuildIcon, fondo: "#ffedd5", color: "#ea580c" },
  diesel: { icono: LocalGasStationIcon, fondo: "#fef3c7", color: "#b45309" },
  programacion: { icono: EventAvailableIcon, fondo: "#dcfce7", color: "#15803d" },
  despacho: { icono: LocalShippingIcon, fondo: "#e0e9fd", color: "#1d4ed8" },
  documentos: { icono: DescriptionIcon, fondo: "#ede9fe", color: "#6d28d9" },
  safety: { icono: FactCheckIcon, fondo: "#ccfbf1", color: "#0f766e" },
  doc_vencido: { icono: EventBusyIcon, fondo: "#fee2e2", color: "#b91c1c" },
  doc_por_vencer: { icono: HourglassTopIcon, fondo: "#fef3c7", color: "#b45309" },
  doc_semanal: { icono: SummarizeIcon, fondo: "#e2e8f0", color: "#334155" },
  comentario: { icono: ChatBubbleOutlineIcon, fondo: "#e0f2fe", color: "#0369a1" },
  sin_diesel: { icono: LocalGasStationIcon, fondo: "#fee2e2", color: "#b91c1c" },
  solicitud_eliminacion: { icono: DeleteSweepOutlinedIcon, fondo: "#fffbeb", color: "#b45309" },
  solicitud_resuelta: { icono: TaskAltIcon, fondo: "#f1f5f9", color: "#334155" },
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

  const [anchorEl, setAnchorEl] = useState(null);
  const [tab, setTab] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [inspecciones, setInspecciones] = useState([]);
  const conocidas = useRef(null);
  const [nomenclaturas, setNomenclaturas] = useState(() => leerNomenclaturas());
  const pedidas = useRef(new Set(Object.keys(nomenclaturas)));
  const [seenIds, setSeenIds] = useState(() => leerIds(seenKey(user?.id)));
  const [ocultas, setOcultas] = useState(() => leerIds(hiddenKey(user?.id)));

  const open = Boolean(anchorEl);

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

  const handleOpen = (e) => {
    setAnchorEl(e.currentTarget);
    fetchNotifications();
  };

  const handleClose = () => {
    setAnchorEl(null);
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
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <Typography variant="body2" sx={{ flexGrow: 1 }}>
            {ids.length === 1 ? "Se quitó 1 notificación leída." : `Se quitaron ${ids.length} notificaciones leídas.`}
          </Typography>
          <Button
            size="small"
            onClick={() => {
              devolverOcultas(ids);
              closeToast();
            }}
            sx={{ textTransform: "none", fontWeight: 800 }}
          >
            Deshacer
          </Button>
        </Box>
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
    <>
      <IconButton onClick={handleOpen} sx={{ color: "#0f172a" }}>
        <Badge badgeContent={unreadCount} color="primary">
          <NotificationsNoneIcon />
        </Badge>
      </IconButton>

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{
          paper: {
            sx: {
              width: 400,
              maxHeight: 560,
              mt: 1,
              borderRadius: 3,
              boxShadow: "0 12px 32px rgba(15, 23, 42, 0.16)",
            },
          },
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", px: 2.5, pt: 2, pb: 1.5 }}>
          <Typography variant="subtitle1" fontWeight={800} color="#0f172a">
            Notice Board
          </Typography>
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
            {isAdmin && (
              <Button
                size="small"
                startIcon={<SettingsIcon fontSize="small" />}
                sx={{ textTransform: "none", fontWeight: 700, color: "#475569", borderRadius: 2 }}
                onClick={() => {
                  handleClose();
                  navigate("/notifications-manager");
                }}
              >
                Administrar
              </Button>
            )}
            <CloseButton size="small" onClick={handleClose}>
              <CloseIcon fontSize="small" />
            </CloseButton>
          </Box>
        </Box>

        <Tabs
          value={tab}
          onChange={(_, v) => setTab(v)}
          sx={{
            px: 2.5,
            minHeight: 36,
            borderBottom: "1px solid #e2e8f0",
            "& .MuiTab-root": { minHeight: 36, textTransform: "none", fontWeight: 700, color: "#64748b" },
            "& .Mui-selected": { color: "#0f172a !important" },
            "& .MuiTabs-indicator": { backgroundColor: "#0f172a" },
          }}
        >
          <Tab label="All" />
          <Tab label="Unread" />
          <Tab label="Read" />
        </Tabs>

        <Box sx={{ maxHeight: 400, overflowY: "auto" }}>
          {groups.length === 0 && (
            <Typography variant="body2" color="#94a3b8" sx={{ px: 2.5, py: 4, textAlign: "center" }}>
              {tab === 1 ? "Estás al día" : "No hay notificaciones"}
            </Typography>
          )}

          {groups.map(({ group, items }) => (
            <Box key={group}>
              <Typography
                variant="caption"
                sx={{ px: 2.5, pt: 1.5, pb: 0.5, display: "block", color: "#94a3b8", fontWeight: 700 }}
              >
                {group}
              </Typography>
              <List disablePadding>
                {items.map((n) => {
                  const isUnread = !seenIds.has(n.id);
                  const { aspecto, titulo, subtitulo, detalle, destino } = presentar(n);
                  const Icono = aspecto.icono;
                  return (
                    <ListItemButton
                      key={n.id}
                      onClick={() => abrir(n, destino)}
                      sx={{
                        px: 2.5,
                        py: 1.25,
                        alignItems: "flex-start",
                        bgcolor: isUnread ? "#f0faf5" : "transparent",
                        "&:hover": { bgcolor: isUnread ? "#e6f6ee" : "#f8fafc" },
                        "&:hover .quitar-notificacion": { opacity: 1 },
                      }}
                    >
                      <ListItemAvatar sx={{ minWidth: 44 }}>
                        <Avatar sx={{ bgcolor: aspecto.fondo, color: aspecto.color, width: 36, height: 36 }}>
                          <Icono fontSize="small" />
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        sx={{ minWidth: 0 }}
                        primary={
                          <Typography variant="body2" fontWeight={800} color="#0f172a">
                            {titulo}
                          </Typography>
                        }
                        secondary={
                          <>
                            <Typography component="span" variant="caption" color="#64748b" noWrap sx={{ display: "block" }}>
                              {subtitulo}
                            </Typography>
                            {detalle && (
                              <Typography component="span" variant="caption" color="#94a3b8" sx={{ display: "block" }}>
                                {detalle}
                              </Typography>
                            )}
                          </>
                        }
                      />
                      <Box sx={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 0.5, ml: 1 }}>
                        <Typography variant="caption" color="#94a3b8" whiteSpace="nowrap">
                          {relativeTime(n.created_at)}
                        </Typography>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                          {isUnread && (
                            <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: "#2563eb" }} />
                          )}
                          <CloseButton
                            className="quitar-notificacion"
                            size="small"
                            title="Quitar de la campana"
                            onClick={(e) => {
                              e.stopPropagation();
                              ocultar(n);
                            }}
                            sx={{ p: 0.25, opacity: 0, transition: "opacity .15s", color: "#94a3b8", "&:focus-visible": { opacity: 1 } }}
                          >
                            <CloseIcon sx={{ fontSize: 16 }} />
                          </CloseButton>
                        </Box>
                      </Box>
                    </ListItemButton>
                  );
                })}
              </List>
              <Divider />
            </Box>
          ))}
        </Box>

        {todas.length > 0 && (
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 1,
              px: 1.5,
              py: 1,
              borderTop: "1px solid #e2e8f0",
              bgcolor: "#fafbfc",
            }}
          >
            <Button
              size="small"
              startIcon={<DoneAllIcon fontSize="small" />}
              disabled={unreadCount === 0}
              onClick={marcarTodasLeidas}
              sx={{ textTransform: "none", fontWeight: 700, color: "#1d4ed8", borderRadius: 2 }}
            >
              Marcar todo como leído
            </Button>
            <Button
              size="small"
              startIcon={<ClearAllIcon fontSize="small" />}
              disabled={leidas.length === 0}
              onClick={limpiarLeidas}
              sx={{ textTransform: "none", fontWeight: 700, color: "#475569", borderRadius: 2 }}
            >
              Limpiar leídas{leidas.length > 0 ? ` (${leidas.length})` : ""}
            </Button>
          </Box>
        )}
      </Popover>
    </>
  );
};

export default NotificationBell;
