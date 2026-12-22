import React, { useState, useMemo } from 'react';
import {
  TableRow, TableCell, IconButton, Collapse, Box, Typography,
  Table, TableHead, TableBody, Chip, Stack, Button, Tooltip
} from '@mui/material';
import {
  KeyboardArrowDown as KeyboardArrowDownIcon, KeyboardArrowUp as KeyboardArrowUpIcon, Edit as EditIcon,
  DeleteOutline as DeleteOutlineIcon, DeleteSweepOutlined as DeleteSweepOutlinedIcon,
  HourglassTop as HourglassTopIcon, History as HistoryIcon,
  InsertDriveFileOutlined as InsertDriveFileOutlinedIcon,
} from './ui/iconos';
import { PhotoProvider, PhotoView } from 'react-photo-view';
import 'react-photo-view/dist/react-photo-view.css';
import { esGastoMXN, totalUSD, totalMXN, tipoGastoPrincipal } from '../utils/gastosValores';
import { money, moneyMXN } from '../screens/Gastos/estilosGastos';
import Swal from 'sweetalert2';
import { useAuthStore } from '../store/useAuthStore';
import { eliminarGasto as eliminarGastoEnServidor } from '../services/solicitudesGastos';

const isImageUrl = (url = '') => /\.(png|jpe?g|gif|webp|bmp|tiff?)$/i.test(url);
const fileName = (path = '') => path.split('/').pop() || '';

// Mismo lenguaje visual que el Administrador de Viajes.
const SUB_HEADER_CELL_SX = {
  fontWeight: 600, color: 'var(--fg-subtle)', fontSize: '0.72rem',
 borderBottom: '1px solid var(--line)',
};
const MICRO_LABEL_SX = {
  color: 'var(--fg-subtle)', fontWeight: 600, fontSize: '0.72rem',
};

const GastoRow = ({ gasto, navigate, mxnRate, puedeEliminar = false, onEliminado, puedeSolicitar = false, solicitudPendiente = false, onSolicitar, onHistorial }) => {
  const [open, setOpen] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const { user } = useAuthStore();
  const detalles = gasto?.detalles ?? [];
  const tickets = gasto?.tickets ?? [];

  const esMXN = esGastoMXN(gasto);
  const totalMostrado = useMemo(() => totalUSD(gasto), [gasto]);
  const { valor: totalMXNMostrado, esConvertido: totalMXNEsConvertido } = useMemo(
    () => totalMXN(gasto, mxnRate),
    [gasto, mxnRate],
  );

  // Resalta la columna que refleja la moneda en la que realmente se capturó el
  // gasto (según el país elegido al crearlo), la otra columna es solo una conversión.
  const esOriginalUSD = !esMXN;
  const esOriginalMXN = esMXN && !totalMXNEsConvertido;
  const originalSx = { color: 'var(--green-700)', fontWeight: 600 };
  const secundarioSx = { color: 'var(--fg-subtle)', fontWeight: 500 };

  const eliminarGasto = async () => {
    const confirmacion = await Swal.fire({
      title: `¿Eliminar el gasto #${gasto.id_gasto}?`,
      html: 'Se revertirá el stock que este gasto haya sumado al inventario.<br/>El gasto dejará de aparecer en la lista.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#b91c1c',
      cancelButtonColor: 'var(--fg-subtle)',
    });

    if (!confirmacion.isConfirmed) return;

    setEliminando(true);
    try {
      await eliminarGastoEnServidor(gasto.id_gasto, user?.id);
      Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Gasto eliminado', showConfirmButton: false, timer: 2000 });
      onEliminado?.();
    } catch (err) {
      Swal.fire('Error', err.message, 'error');
    } finally {
      setEliminando(false);
    }
  };

  const lastExpenseType = tipoGastoPrincipal(gasto) || '—';

  // Franja de color a la izquierda de la fila según el país del gasto.
  const accentColor = esMXN ? 'var(--teal-600)' : 'var(--indigo-600)';

  return (
    <>
      <TableRow hover sx={{ '& > *': { borderBottom: 'unset' } }}>
        <TableCell padding="checkbox" sx={{ borderLeft: `3px solid ${accentColor}` }}>
          <IconButton size="small" onClick={() => setOpen((p) => !p)} sx={{ color: 'var(--fg-subtle)' }}>
            {open ? <KeyboardArrowUpIcon fontSize="small" /> : <KeyboardArrowDownIcon fontSize="small" />}
          </IconButton>
        </TableCell>

        <TableCell>
          <Typography variant="body2" fontWeight={600} color="var(--fg)">#{gasto.id_gasto}</Typography>
          {detalles.length > 1 && (
            <Typography variant="caption" color="var(--fg-subtle)">{detalles.length} conceptos</Typography>
          )}
        </TableCell>

        <TableCell>
          <Typography variant="body2" color="var(--fg-2)" noWrap sx={{ maxWidth: 220 }} title={lastExpenseType}>
            {lastExpenseType}
          </Typography>
        </TableCell>

        <TableCell sx={{ whiteSpace: 'nowrap', color: 'var(--fg-muted)' }}>
          {gasto.fecha_gasto}
          {solicitudPendiente && (
            <Tooltip title="Alguien pidió eliminar este gasto; está en revisión.">
              <Chip
                size="small"
                icon={<HourglassTopIcon sx={{ fontSize: 14 }} />}
                label="Eliminación solicitada"
                sx={{ display: 'flex', width: 'fit-content', mt: 0.5, height: 20, fontSize: '0.72rem', fontWeight: 600, bgcolor: 'var(--amber-50)', color: 'var(--amber-700)', border: '1px solid var(--amber-200)', '& .MuiChip-icon': { color: 'var(--amber-700)' } }}
              />
            </Tooltip>
          )}
        </TableCell>

        <TableCell>
          <Chip
            size="small"
            label={gasto.pais || '—'}
            sx={{
              height: 22, fontSize: '0.7rem', fontWeight: 600, 
              bgcolor: esMXN ? 'var(--teal-50)' : 'var(--indigo-50)',
              color: esMXN ? 'var(--teal-700)' : 'var(--indigo-700)',
              border: `1px solid ${esMXN ? '#99f6e4' : '#e0e7ff'}`,
            }}
          />
        </TableCell>

        <TableCell align="right">
          <Tooltip title={esOriginalUSD ? 'Monto original (el gasto se registró en USD)' : 'Conversión a dólares'}>
            <Box component="span" sx={esOriginalUSD ? originalSx : secundarioSx}>{money(totalMostrado)}</Box>
          </Tooltip>
        </TableCell>

        <TableCell align="right">
          {totalMXNMostrado === null ? (
            <Typography variant="body2" color="var(--fg-faint)">—</Typography>
          ) : totalMXNEsConvertido ? (
            <Tooltip title="Convertido con la tasa de cambio de hoy (el gasto se registró en USD)">
              <Box component="span" sx={{ ...secundarioSx, cursor: 'help', borderBottom: '1px dashed var(--line-strong)' }}>
                {moneyMXN(totalMXNMostrado)}
              </Box>
            </Tooltip>
          ) : (
            <Tooltip title="Monto original (el gasto se registró en MXN)" disableHoverListener={!esOriginalMXN}>
              <Box component="span" sx={esOriginalMXN ? originalSx : secundarioSx}>{moneyMXN(totalMXNMostrado)}</Box>
            </Tooltip>
          )}
        </TableCell>

        <TableCell sx={{ color: 'var(--fg-muted)' }}>{gasto.created_name || '—'}</TableCell>

        <TableCell>
          {gasto.updated_name
            ? <Typography variant="body2" color="var(--fg-muted)">{gasto.updated_name}</Typography>
            : <Typography variant="body2" color="var(--fg-faint)">—</Typography>}
        </TableCell>

        <TableCell align="center">
          <Tooltip title="Editar gasto">
            <IconButton
              size="small"
              onClick={() => navigate(`/edit-expense/${gasto.id_gasto}`)}
              sx={{
                color: 'var(--fg-2)', border: '1px solid var(--line)', borderRadius: 1.5,
                '&:hover': { bgcolor: 'var(--accion)', color: '#fff', borderColor: 'var(--marca-texto)' },
              }}
            >
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          {onHistorial && (
            <Tooltip title="Historial">
              <IconButton
                size="small"
                onClick={() => onHistorial(gasto)}
                aria-label="Historial"
                sx={{
                  ml: 0.5,
                  color: 'var(--fg-muted)', border: '1px solid var(--line)', borderRadius: 1.5,
                  '&:hover': { bgcolor: 'var(--accion)', color: '#fff', borderColor: 'var(--marca-texto)' },
                }}
              >
                <HistoryIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}

          {puedeEliminar && (
            <Tooltip title="Eliminar gasto">
              <span>
                <IconButton
                  size="small"
                  onClick={eliminarGasto}
                  disabled={eliminando}
                  sx={{
                    ml: 0.5,
                    color: 'var(--red-700)', border: '1px solid var(--red-200)', borderRadius: 1.5,
                    '&:hover': { bgcolor: '#b91c1c', color: '#fff', borderColor: 'var(--red-700)' },
                  }}
                >
                  <DeleteOutlineIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
          )}

          {!puedeEliminar && puedeSolicitar && (
            <Tooltip title={solicitudPendiente ? 'Ya hay una solicitud en revisión' : 'Solicitar que se elimine'}>
              <span>
                <IconButton
                  size="small"
                  onClick={() => onSolicitar?.(gasto)}
                  disabled={solicitudPendiente}
                  aria-label="Solicitar eliminación"
                  sx={{
                    ml: 0.5,
                    color: 'var(--amber-700)', border: '1px solid var(--amber-200)', borderRadius: 1.5,
                    '&:hover': { bgcolor: '#b45309', color: '#fff', borderColor: 'var(--amber-700)' },
                  }}
                >
                  <DeleteSweepOutlinedIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
          )}
        </TableCell>
      </TableRow>

      <TableRow>
        <TableCell style={{ paddingBottom: 0, paddingTop: 0 }} colSpan={10}>
          <Collapse in={open} timeout="auto" unmountOnExit>
            <Box sx={{ my: 1.5, mx: 1, p: 2.5, border: '1px solid var(--line)', borderRadius: 2, bgcolor: 'var(--surface-2)' }}>
              <Typography variant="overline" sx={MICRO_LABEL_SX}>
                Detalle del gasto #{gasto.id_gasto}
              </Typography>

              {detalles.length === 0 ? (
                <Typography variant="body2" color="var(--fg-subtle)" sx={{ mt: 1 }}>
                  Sin conceptos registrados.
                </Typography>
              ) : (
                <Table size="small" sx={{ mb: 3, mt: 1, bgcolor: 'var(--surface)', borderRadius: 2, border: '1px solid var(--line)' }}>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={SUB_HEADER_CELL_SX}>Expense Type</TableCell>
                      <TableCell sx={SUB_HEADER_CELL_SX}>Category</TableCell>
                      <TableCell sx={SUB_HEADER_CELL_SX}>Subcategory</TableCell>
                      <TableCell sx={SUB_HEADER_CELL_SX}>Description</TableCell>
                      <TableCell align="right" sx={SUB_HEADER_CELL_SX}>Qty</TableCell>
                      <TableCell align="right" sx={SUB_HEADER_CELL_SX}>Unit Price</TableCell>
                      <TableCell align="right" sx={SUB_HEADER_CELL_SX}>Subtotal</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {detalles.map((d) => {
                      const cant = parseFloat(d.cantidad_articulo ?? 0) || 0;
                      const pu = parseFloat(d.precio_unitario ?? 0) || 0;
                      const sub = cant * pu;
                      
                      return (
                        <TableRow key={d.id_detalle_gasto} hover>
                          <TableCell sx={{ color: 'var(--fg)', fontWeight: 600 }}>{d.tipo_gasto || '—'}</TableCell>
                          <TableCell sx={{ color: 'var(--fg-subtle)', fontSize: '0.82rem' }}>
                            {d.nombre_categoria || '—'}
                          </TableCell>
                          <TableCell sx={{ color: 'var(--fg-subtle)', fontSize: '0.82rem' }}>
                            {d.nombre_subcategoria || '—'}
                          </TableCell>
                          <TableCell sx={{ color: 'var(--fg-2)' }}>{d.descripcion_articulo || '—'}</TableCell>
                          <TableCell align="right" sx={{ color: 'var(--fg-muted)' }}>{cant}</TableCell>
                          <TableCell align="right" sx={{ color: 'var(--fg-muted)' }}>{money(pu)}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 600, color: 'var(--fg)' }}>{money(sub)}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}

              <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
                <Typography variant="overline" sx={MICRO_LABEL_SX}>Documentos</Typography>
                <Chip
                  size="small"
                  label={tickets.length}
                  sx={{ height: 18, fontSize: '0.72rem', fontWeight: 600, bgcolor: 'var(--surface-4)', color: 'var(--fg-muted)' }}
                />
              </Stack>

              {tickets.length === 0 ? (
                <Typography variant="body2" color="var(--fg-subtle)">Sin documentos adjuntos.</Typography>
              ) : (
                <PhotoProvider>
                  <Stack direction="row" spacing={1.5} sx={{ flexWrap: 'wrap', gap: 1.5 }}>
                    {tickets.map((t) => {
                      const url = t.url || t.ruta_archivo;
                      const name = t.nombre_original || fileName(url);
                      const esImg = isImageUrl(url);
                      return (
                        <Box
                          key={t.id_documento}
                          sx={{ width: 132, border: '1px solid var(--line)', borderRadius: 2, p: 1, textAlign: 'center', bgcolor: 'var(--surface)' }}
                        >
                          {esImg ? (
                            <PhotoView src={url}>
                              <img src={url} alt={name} style={{ width: '100%', height: 84, objectFit: 'cover', borderRadius: 6, cursor: 'zoom-in' }} />
                            </PhotoView>
                          ) : (
                            <Box sx={{
                              height: 84, display: 'flex', flexDirection: 'column', alignItems: 'center',
                              justifyContent: 'center', gap: 0.5, borderRadius: 1.5, bgcolor: 'var(--surface-2)',
                              border: '1px dashed var(--line-strong)',
                            }}>
                              <InsertDriveFileOutlinedIcon sx={{ fontSize: 22, color: 'var(--fg-subtle)' }} />
                              <Typography variant="caption" color="var(--fg-subtle)" sx={{ fontSize: '0.72rem' }}>
                                {t.tipo_documento || 'Doc'}
                              </Typography>
                            </Box>
                          )}
                          <Typography variant="caption" noWrap sx={{ display: 'block', mt: 0.75, color: 'var(--fg-subtle)', fontSize: '0.72rem' }} title={name}>
                            {name}
                          </Typography>
                          <Button
                            size="small"
                            href={url}
                            target="_blank"
                            sx={{ mt: 0.25, fontSize: '0.72rem', textTransform: 'none', fontWeight: 600, color: 'var(--fg-2)' }}
                          >
                            Ver
                          </Button>
                        </Box>
                      );
                    })}
                  </Stack>
                </PhotoProvider>
              )}
            </Box>
          </Collapse>
        </TableCell>
      </TableRow>
    </>
  );
};

export default GastoRow;
