import { useEffect, useState, useMemo, useCallback, useRef } from "react";
import {
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper,
  TablePagination, TextField, Box, Typography, CircularProgress, Chip, Button,
  Stack, Tooltip, IconButton, InputAdornment, Tabs, Tab, Alert, MenuItem
} from "@/components/ui/piezas";
import { FilasCargando } from '@/components/ui/cargando';

import {
  Visibility as VisibilityIcon, Paid as PaidIcon, AssignmentInd as AssignmentIndIcon, Search as SearchIcon,
  LocalShipping as LocalShippingIcon, Route as RouteIcon, TaskAlt as TaskAltIcon,
} from '../../components/ui/iconos';

import Swal from '@/components/ui/dialogo';
import { useNavigate } from 'react-router-dom';
import CatalogoTrayectos from '../../components/PagosMx/CatalogoTrayectos';
import BotonActualizar from '../../components/BotonActualizar';
import { useAuthStore } from '../../store/useAuthStore';
import { paisesPermitidos } from '../../utils/pagos';
import {
  PAGE_SHELL_SX, PAGE_OVERLINE_SX, PAGE_TITLE_SX, TABS_WRAPPER_SX, TAB_SX, CARD_SX, SECTION_LABEL_SX,
  HEADER_ROW_SX, HEADER_CELL_SX, TABLE_CONTAINER_SX, PAGINATION_BOX_SX, PAGINATION_SX,
  CHIP_SX, CHIP_OK_SX, GHOST_BTN_SX, ICON_BTN_SX, CELL_STRONG_SX, CELL_SX, CELL_MUTED_SX,
} from '../../styles/estilosTabla';
import {
  PAIS, autorizarPagoPorTrayecto, crearTrayectosSinMonto, obtenerDatosPagos, obtenerTrayectos, pesos, sugerirTrayecto,
  trayectosPorCrear
} from '../../services/pagosMx';
import { avisarFallo } from '../../utils/avisarFallo';
import { mensajeDeError } from '../../utils/errores';
import { CargaFallida } from '@/components/ui/cargaFallida';

const apiHost = import.meta.env.VITE_API_HOST;

const money = (v) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(Number(v || 0));

const CHIP_AVISO_SX = { ...CHIP_SX, bgcolor: 'var(--amber-50)', color: 'var(--amber-700)', border: '1px solid var(--amber-200)' };
const CHIP_INFO_SX = { ...CHIP_SX, bgcolor: 'var(--blue-50)', color: 'var(--blue-700)', border: '1px solid var(--blue-200)' };
const CHIP_NEUTRO_SX = { ...CHIP_SX, bgcolor: 'var(--surface-2)', color: 'var(--fg-muted)', border: '1px solid var(--line)' };

const ESTATUS_PAGO = {
  0: { label: 'Pendiente de autorización', sx: CHIP_AVISO_SX },
  1: { label: 'Pagado', sx: CHIP_OK_SX },
  2: { label: 'Autorizado · por pagar', sx: CHIP_INFO_SX },
};

const PaymentStatusChip = ({ value }) => {
  const estatus = ESTATUS_PAGO[String(value)] || { label: 'Desconocido', sx: CHIP_NEUTRO_SX };
  return <Chip label={estatus.label} size="small" sx={estatus.sx} />;
};

const ESTATUS_VIAJE = {
  Completed: CHIP_OK_SX,
  'Almost Over': CHIP_INFO_SX,
  'In Transit': CHIP_AVISO_SX,
};

const StatusTrip = ({ value }) => (
  <Chip label={value || 'Desconocido'} size="small" sx={ESTATUS_VIAJE[String(value)] || CHIP_NEUTRO_SX} />
);

const ACCION_BTN_SX = { textTransform: 'none', borderRadius: 2, px: 2, py: 0.5, minWidth: 96, fontSize: '0.75rem', fontWeight: 600, boxShadow: 'none' };

const PaymentDrivers = () => {
  const navigate = useNavigate();
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fallo, setFallo] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  
  const [tabValue, setTabValue] = useState(0);

  const usuario = useAuthStore(estado => estado.user);
  const permisos = useAuthStore(estado => estado.userPermissions);
  const esAdmin = usuario?.tipo_usuario?.toLowerCase() === 'admin';
  const paises = useMemo(() => paisesPermitidos(permisos, esAdmin), [permisos, esAdmin]);
  const [paisElegido, setPais] = useState(PAIS.US);
  const pais = paises.includes(paisElegido) ? paisElegido : paises[0] || null;
  const [datosPagos, setDatosPagos] = useState({ viajes: new Map(), asignaciones: new Map() });
  const [trayectos, setTrayectos] = useState([]);
  const [errorTrayectos, setErrorTrayectos] = useState(null);
  const [trayectosListos, setTrayectosListos] = useState(false);
  const intentados = useRef(new Set());
  const [elegidos, setElegidos] = useState({});
  const [catalogoAbierto, setCatalogoAbierto] = useState(false);
  const [autorizando, setAutorizando] = useState(null);

  const cargarTrayectos = useCallback(async () => {
    try {
      const [datos, catalogo] = await Promise.all([obtenerDatosPagos(), obtenerTrayectos()]);
      setDatosPagos(datos);
      setTrayectos(catalogo);
      setTrayectosListos(true);
      setErrorTrayectos(null);
    } catch (err) {
      setErrorTrayectos(mensajeDeError(err));
    }
  }, []);

  useEffect(() => {
    cargarTrayectos();
  }, [cargarTrayectos]);

  const fetchPayments = useCallback(async () => {
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("op", "All_paymentDrivers");

      const res = await fetch(`${apiHost}/formularios.php`, { method: "POST", body: fd });
      
      const json = await res.json();

      if (json.status === "success" && Array.isArray(json.data)) {
        setFallo(false);
        const rawData = json.data.map((t) => ({
          trip_id: Number(t.trip_id),
          trip_number: t.trip_number,
          driver_id: Number(t.driver_id),
          nombre: t.nombre,
          stages_count: Number(t.stages_count ?? 0),
          total_tarifa: Number(t.total_tarifa ?? 0),
          total_millas_cortas: Number(t.total_millas_cortas ?? 0),
          status_payment: t.status_payment,
          Pago_driver: t.Pago_driver ? Number(t.Pago_driver) : 0,
          status_trip: t.status_txt
        }));
        
        const uniqueTripsMap = new Map();
        
        rawData.forEach(item => {
            const uniqueKey = `${item.trip_id}-${item.driver_id}`;
            if (!uniqueTripsMap.has(uniqueKey)) {
                uniqueTripsMap.set(uniqueKey, item);
            }
        });

        const uniqueNorm = Array.from(uniqueTripsMap.values());

        setTrips(uniqueNorm);

      } else {
        setFallo(true);
      }
    } catch (err) {
      console.error("Error cargando pagos:", err);
            setFallo(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
    setPage(0);
  };

  const handleFinalizarPago = async (tripId, driverId, nomenclatura) => {
    Swal.fire({
        title: '¿Marcar como pagado?',
        text: "El viaje quedará como pagado.",
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#2e7d32',
        cancelButtonColor: '#d33',
        confirmButtonText: 'Marcar como pagado',
        cancelButtonText: 'Cancelar'
    }).then(async (result) => {
        if (result.isConfirmed) {
            try {
                const fd = new FormData();
                fd.append("op", "update_ticket_pago");
                fd.append("trip_id", tripId);

                const res = await fetch(`${apiHost}/formularios.php`, { method: "POST", body: fd });
                const json = await res.json();

                if (json.status === "success") {
                  const fdPush = new FormData();
                  fdPush.append("op", "send_push");
                  fdPush.append("driver_id", driverId);
                  fdPush.append("title", "Pago realizado");
                  fdPush.append("body", `Se registró el pago de tu viaje ${nomenclatura}.`);

                  fetch(`${apiHost}/Mobile.php`, { method: "POST", body: fdPush }).catch((err) => avisarFallo('El pago se guardó, pero no se pudo avisar al operador', err));

                  Swal.fire('Pago actualizado', '', "success");
                  fetchPayments();
                } else {
                  Swal.fire('No se pudo actualizar el pago', '', "error");
                }
              } catch {
                Swal.fire('No se pudo conectar con el servidor', '', "error");
              }
        }
    })
  };

  const conPais = useMemo(() => trips.map((t) => {
    const viaje = datosPagos.viajes.get(String(t.trip_id));
    return {
      ...t,
      nomenclatura: viaje?.nomenclatura || t.trip_number,
      pais: viaje?.pais || PAIS.US,
      recorrido: viaje?.recorrido || [],
      asignacion: datosPagos.asignaciones.get(`${t.trip_id}-${t.driver_id}`) || null,
    };
  }), [trips, datosPagos]);

  const conteoPais = useMemo(() => {
    const pendientes = conPais.filter((t) => String(t.status_payment) !== "1");
    return {
      [PAIS.US]: pendientes.filter((t) => t.pais === PAIS.US).length,
      [PAIS.MX]: pendientes.filter((t) => t.pais === PAIS.MX).length,
    };
  }, [conPais]);

  const conteoEstado = useMemo(() => {
    const delPais = conPais.filter((t) => t.pais === pais);
    const pagados = delPais.filter((t) => String(t.status_payment) === "1").length;
    return { pendientes: delPais.length - pagados, pagados };
  }, [conPais, pais]);

  const actualizar = () => Promise.all([fetchPayments(), cargarTrayectos()]);

  const trayectoDe = (t) => {
    const clave = `${t.trip_id}-${t.driver_id}`;
    if (elegidos[clave] !== undefined) return trayectos.find((x) => x.id === elegidos[clave]) || null;
    if (t.asignacion) return trayectos.find((x) => x.id === t.asignacion.trayectoId) || null;
    return sugerirTrayecto(t.recorrido, trayectos);
  };

  const handleAutorizarTrayecto = async (t, trayecto) => {
    const confirmacion = await Swal.fire({
      title: '¿Autorizar pago?',
      html: `<p><b>${t.nomenclatura}</b> · ${t.nombre}</p><p>Trayecto: <b>${trayecto.nombre}</b></p><h3 style="color:var(--c-2e7d32)">${pesos(trayecto.monto)}</h3>`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#2e7d32',
      confirmButtonText: 'Autorizar',
      cancelButtonText: 'Cancelar',
    });
    if (!confirmacion.isConfirmed) return;

    const clave = `${t.trip_id}-${t.driver_id}`;
    setAutorizando(clave);
    try {
      await autorizarPagoPorTrayecto({ tripId: t.trip_id, driverId: t.driver_id, trayecto, usuarioId: usuario?.id });
      setElegidos((prev) => {
        const siguiente = { ...prev };
        delete siguiente[clave];
        return siguiente;
      });
      await Promise.all([fetchPayments(), cargarTrayectos()]);
    } catch (err) {
      Swal.fire('No se pudo completar la operación', mensajeDeError(err), "error");
    } finally {
      setAutorizando(null);
    }
  };

  const esMx = pais === PAIS.MX;

  useEffect(() => {
    if (!esMx || loading || !trayectosListos) return;
    const sinTrayecto = conPais.filter((t) => t.pais === PAIS.MX && String(t.status_payment) === "0" && !t.asignacion);
    const nombres = trayectosPorCrear(sinTrayecto, trayectos).filter((nombre) => !intentados.current.has(nombre.toLowerCase()));
    if (nombres.length === 0) return;
    nombres.forEach((nombre) => intentados.current.add(nombre.toLowerCase()));
    crearTrayectosSinMonto(nombres).then((creados) => {
      if (creados.length > 0) cargarTrayectos();
    });
  }, [esMx, loading, trayectosListos, conPais, trayectos, cargarTrayectos]);
  const columnas = esMx ? 9 : 8;

  const filtered = useMemo(() => {
    let result = conPais.filter((t) => t.pais === pais);

    if (tabValue === 0) {
        result = result.filter(t => String(t.status_payment) !== "1");
    } else {
        result = result.filter(t => String(t.status_payment) === "1");
    }

    const q = search.trim().toLowerCase();
    if (q) {
        result = result.filter((t) => (t.nomenclatura || "").toLowerCase().includes(q) || (t.nombre || "").toLowerCase().includes(q));
    }
    
    return result;
  }, [conPais, pais, search, tabValue]);

  const pageTrips = filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  if (!pais) {
    return (
      <Box sx={PAGE_SHELL_SX}>
        <Alert severity="info">
          No tienes permiso para ver pagos de US ni de MX. Solicítalo a un administrador.
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={PAGE_SHELL_SX}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-end" mb={4} flexWrap="wrap" gap={2}>
        <Box>
          <Typography variant="overline" sx={PAGE_OVERLINE_SX}>Finanzas · Pagos</Typography>
          <Typography variant="h4" component="h1" fontWeight={650} color="var(--fg)" letterSpacing="-0.02em" sx={PAGE_TITLE_SX}>
            Pago a operadores
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
          {esMx && (
            <Button variant="outlined" startIcon={<RouteIcon />} onClick={() => setCatalogoAbierto(true)} sx={GHOST_BTN_SX}>
              Trayectos MX
            </Button>
          )}
          <Button variant="outlined" startIcon={<AssignmentIndIcon />} onClick={() => navigate(`/millasDriversTable`)} sx={GHOST_BTN_SX}>
            Administrar drivers
          </Button>
          <BotonActualizar onActualizar={actualizar} />
        </Stack>
      </Stack>

      <Stack direction="row" flexWrap="wrap" columnGap={2}>
        <Box sx={TABS_WRAPPER_SX}>
          <Tabs
            value={pais}
            onChange={(_e, valor) => { setPais(valor); setPage(0); }}
            TabIndicatorProps={{ sx: { display: 'none' } }}
            sx={{ minHeight: 0, '& .ImaTabs-flexContainer': { gap: 0.5 } }}
          >
            {paises.map((codigo) => (
              <Tab key={codigo} value={codigo} disableRipple sx={TAB_SX} label={`Viajes ${codigo} · ${conteoPais[codigo]}`} />
            ))}
          </Tabs>
        </Box>

        <Box sx={TABS_WRAPPER_SX}>
          <Tabs
            value={tabValue}
            onChange={handleTabChange}
            TabIndicatorProps={{ sx: { display: 'none' } }}
            sx={{ minHeight: 0, '& .ImaTabs-flexContainer': { gap: 0.5 } }}
          >
            <Tab disableRipple sx={TAB_SX} label={`Pendientes de pago · ${conteoEstado.pendientes}`} />
            <Tab disableRipple sx={TAB_SX} label={`Historial pagados · ${conteoEstado.pagados}`} />
          </Tabs>
        </Box>
      </Stack>

      <Paper elevation={0} sx={{ ...CARD_SX, mb: 3 }}>
        <Box>
          <TextField
            size="small"
            placeholder="Buscar por viaje u operador…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0); }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ fontSize: 18, color: 'var(--fg-subtle)' }} />
                  </InputAdornment>
                ),
                sx: { bgcolor: 'var(--surface)', minWidth: 320 },
              },
            }}
          />
        </Box>
      </Paper>

      {fallo && <CargaFallida que="los pagos" hayDatos={trips.length > 0} cargando={loading} onReintentar={fetchPayments} />}

      {errorTrayectos && (
        <Alert severity="warning" sx={{ mb: 2 }} action={<Button onClick={cargarTrayectos}>Reintentar</Button>}>
          No se pudo cargar la separación US / MX ni los trayectos: {errorTrayectos}
        </Alert>
      )}

      {esMx && tabValue === 0 && trayectos.some((x) => x.activo && x.monto <= 0) && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Hay trayectos sin monto: {trayectos.filter((x) => x.activo && x.monto <= 0).map((x) => x.nombre).join(', ')}. Captura su monto en «Trayectos MX» para autorizar esos viajes.
        </Alert>
      )}

      {/* Tabla de Resultados */}
      <TableContainer fijarUltima component={Paper} elevation={0} sx={{ ...TABLE_CONTAINER_SX, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={HEADER_ROW_SX}>
              <TableCell sx={HEADER_CELL_SX}>Trip #</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Operador</TableCell>
              <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'center' }}>Etapas</TableCell>
              {esMx ? (
                <>
                  <TableCell sx={HEADER_CELL_SX}>Recorrido</TableCell>
                  <TableCell sx={{ ...HEADER_CELL_SX, minWidth: 190 }}>Trayecto</TableCell>
                </>
              ) : (
                <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'right' }}>Millas</TableCell>
              )}
              <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'right' }}>Monto pago</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Estatus pago</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Estatus viaje</TableCell>
              <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'center' }}>Acciones</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {loading ? (
              <FilasCargando columnas={columnas} />
            ) : pageTrips.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columnas} align="center" sx={{ py: 6 }}>
                  <Typography color="var(--fg-subtle)" variant="body2">
                      {fallo && trips.length === 0 ? 'Sin datos por mostrar.' : tabValue === 0 
                        ? "No hay pagos pendientes." 
                        : "No se encontraron pagos en el historial."}
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              pageTrips.map((t) => {
                const isAutorizado = String(t.status_payment) === "2";
                // const isPagado = String(t.status_payment) === "1";

                const uniqueKey = `${t.trip_id}-${t.driver_id}`;
                const isPendiente = String(t.status_payment) === "0";
                const trayecto = esMx ? trayectoDe(t) : null;
                const sugerido = esMx && trayecto && elegidos[uniqueKey] === undefined && !t.asignacion;

                return (
                  <TableRow key={uniqueKey} hover>
                    <TableCell>
                        <Typography variant="body2" sx={{ ...CELL_STRONG_SX, whiteSpace: "nowrap" }}>{t.nomenclatura}</Typography>
                    </TableCell>
                    <TableCell>
                        <Stack direction="row" alignItems="center" spacing={1}>
                            <LocalShippingIcon sx={{ fontSize: 16, color: 'var(--fg-subtle)' }} />
                            <Typography variant="body2" sx={CELL_SX}>{t.nombre}</Typography>
                        </Stack>
                    </TableCell>
                    <TableCell align="center">
                        <Chip label={t.stages_count} size="small" sx={CHIP_NEUTRO_SX} />
                    </TableCell>
                    {esMx ? (
                      <>
                        <TableCell>
                          <Typography variant="caption" sx={CELL_MUTED_SX}>
                            {t.recorrido.length ? t.recorrido.join(' → ') : '—'}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          {isPendiente ? (
                            <TextField
                              select
                              size="small"
                              fullWidth
                              value={trayecto?.id ?? ''}
                              onChange={(e) => setElegidos((prev) => ({ ...prev, [uniqueKey]: e.target.value }))}
                              helperText={sugerido ? 'Sugerido por el recorrido' : ' '}
                              SelectProps={{ displayEmpty: true }}
                              FormHelperTextProps={{ sx: { m: 0, mt: 0.25, fontSize: '0.72rem' } }}
                            >
                              <MenuItem value="" disabled>Elegir trayecto</MenuItem>
                              {trayectos.filter((x) => x.activo).map((x) => (
                                <MenuItem key={x.id} value={x.id}>
                                  {x.nombre} · {x.monto > 0 ? pesos(x.monto) : 'sin monto'}
                                </MenuItem>
                              ))}
                            </TextField>
                          ) : (
                            <Typography variant="body2" fontWeight={600}>
                              {t.asignacion?.trayecto || '—'}
                            </Typography>
                          )}
                        </TableCell>
                      </>
                    ) : (
                      <TableCell align="right" sx={{ ...CELL_SX, fontVariantNumeric: 'lining-nums' }}>{t.total_millas_cortas}</TableCell>
                    )}

                    <TableCell align="right">
                      {esMx ? (
                        isPendiente ? (
                          <Typography fontWeight={600} color={trayecto?.monto > 0 ? "success.main" : "text.secondary"}>
                            {trayecto?.monto > 0 ? pesos(trayecto.monto) : "---"}
                          </Typography>
                        ) : t.asignacion ? (
                          <Typography fontWeight={600} color="success.main">{pesos(t.asignacion.monto)}</Typography>
                        ) : (
                          <Tooltip title="Pagado antes de los trayectos, por millas">
                            <Typography fontWeight={600} color="text.secondary" sx={{ whiteSpace: "nowrap" }}>
                              {t.Pago_driver ? `${money(t.Pago_driver)} USD` : "---"}
                            </Typography>
                          </Tooltip>
                        )
                      ) : (
                        <Typography fontWeight={600} color="success.main">
                            {t.Pago_driver ? money(t.Pago_driver) : "---"}
                        </Typography>
                      )}
                    </TableCell>

                    <TableCell>
                      <PaymentStatusChip value={t.status_payment} />
                    </TableCell>

                    <TableCell>
                      <StatusTrip value={t.status_trip} />
                    </TableCell>

                    <TableCell align="center">
                      <Stack direction="row" spacing={1} justifyContent="center">
                        {esMx && isPendiente && (
                          <Tooltip title={!trayecto ? "Selecciona el trayecto" : trayecto.monto <= 0 ? "El trayecto no tiene monto" : "Autorizar pago"}>
                            <span>
                              <Button
                                variant="outlined"
                                color="primary"
                                size="small"
                                disabled={!trayecto || trayecto.monto <= 0 || autorizando === uniqueKey}
                                onClick={() => handleAutorizarTrayecto(t, trayecto)}
                                startIcon={autorizando === uniqueKey ? <CircularProgress size={14} /> : <TaskAltIcon />}
                                sx={ACCION_BTN_SX}
                              >
                                Autorizar
                              </Button>
                            </span>
                          </Tooltip>
                        )}

                        {!esMx && (
                        <Tooltip title="Ver ticket">
                          <span>
                              <IconButton aria-label="Ver ticket"
                                  size="small"
                                  onClick={() => navigate(`/ticketPayment/${t.trip_id}`, { state: { driver_id: t.driver_id } })}
                                  sx={ICON_BTN_SX}
                              >
                                  <VisibilityIcon fontSize="small" />
                              </IconButton>
                          </span>
                        </Tooltip>
                        )}

                        {tabValue === 0 && (!esMx || isAutorizado) && (
                            <Tooltip title={!isAutorizado ? "Requiere autorización" : "Finalizar pago"}>
                                <span>
                                <Button
                                    variant="contained"
                                    color="success"
                                    size="small"
                                    disabled={!isAutorizado}
                                    onClick={() => handleFinalizarPago(t.trip_id, t.driver_id, t.nomenclatura)}
                                    startIcon={<PaidIcon />}
                                    sx={ACCION_BTN_SX}
                                >
                                    Pagar
                                </Button>
                                </span>
                            </Tooltip>
                        )}
                      </Stack>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Box sx={PAGINATION_BOX_SX}>
        <TablePagination
          rowsPerPageOptions={[25, 50, 100]}
          component="div"
          count={filtered.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={(e, newPage) => setPage(newPage)}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
          labelRowsPerPage="Filas por página:"
          sx={PAGINATION_SX}
        />
      </Box>

      <CatalogoTrayectos
        open={catalogoAbierto}
        onClose={() => setCatalogoAbierto(false)}
        trayectos={trayectos}
        onCambio={cargarTrayectos}
      />
    </Box>
  );
};

export default PaymentDrivers;