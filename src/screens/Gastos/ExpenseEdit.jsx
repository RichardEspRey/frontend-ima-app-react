import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Grid, Paper, Typography, TextField, Button,
  Stack, Divider, IconButton, Chip, Tooltip
} from '@/components/ui/piezas';
import { FormularioCargando } from '@/components/ui/cargando';
import {
  DeleteOutline as DeleteOutlineIcon, Save as SaveIcon, AttachFile as AttachFileIcon,
  InsertDriveFileOutlined as InsertDriveFileOutlinedIcon, Add as AddIcon, ArrowBack as ArrowBackIcon,
  ReceiptLongOutlined as ReceiptLongOutlinedIcon,
} from '../../components/ui/iconos';
import { Select } from '@/components/ui/listaDesplegable';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import Swal from '@/components/ui/dialogo';
import { PhotoProvider, PhotoView } from 'react-photo-view';
import 'react-photo-view/dist/react-photo-view.css';

import { fechaCorta, fechaISOLocal } from '../../utils/fechas';
import useFetchSubcategories from '../../hooks/expense_hooks/useFetchSubcategories';
import useFetchCategories from '../../hooks/expense_hooks/useFetchCategories';
import useFetchExpenseTypes from '../../hooks/expense_hooks/useFetchExpenseTypes';
import useFetchExchangeRate from '../../hooks/useFetchExchangeRate';
import { useAuthStore } from '../../store/useAuthStore';
import FieldLabel from '../../components/Gastos/FieldLabel';
import {
  SECTION_LABEL_SX, CARD_SX, DARK_BTN_SX, GHOST_BTN_SX,
  customSelectStyles, DATEPICKER_CSS, money,
} from './estilosGastos';
import { mensajeDeError } from '../../utils/errores';
import { erroresDeEdicion } from '../../utils/erroresDeCaptura';
import { valorNumerico } from '../../utils/numeros';
import { useRevision } from '../../hooks/useRevision';
import { CampoNumero } from '@/components/ui/campoNumero';
import { AvisoFaltan, CampoValidado } from '@/components/ui/campoValidado';
import { ListaViva } from '@/components/ui/listaViva';

// La app móvil puede subir el "ticket" como PDF escaneado en vez de imagen
// (ej. archivos "scan_*.pdf"), no solo JPG/PNG. Un <img> no puede mostrar un PDF.
const isImageUrl = (url = '') => /\.(png|jpe?g|gif|webp|bmp|tiff?)$/i.test(url);

const ExpenseEdit = () => {
  const { id_gasto } = useParams();
  const navigate = useNavigate();
  const apiHost = import.meta.env.VITE_API_HOST;
  const { user } = useAuthStore();

  const [country, setCountry] = useState(null);
  const [expenseDate, setExpenseDate] = useState(new Date());
  const [totalAmount, setTotalAmount] = useState('0.00');
  // La columna "Total (MX)" de la tabla sale de cantidad_original: sin estos
  // campos un gasto en pesos no se puede corregir.
  const [originalAmount, setOriginalAmount] = useState('');
  const { exchangeRate, setExchangeRate, fetchExchangeRate } = useFetchExchangeRate();
  const [expenseDetails, setExpenseDetails] = useState([]);
  
  const [deletedDetails, setDeletedDetails] = useState([]);
  const [deletedFiles, setDeletedFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const { expenseTypes, loading: typesLoading } = useFetchExpenseTypes();
  const { maintenanceCategories, loading: catLoading } = useFetchCategories();
  const { subcategories, loading: subLoading } = useFetchSubcategories();
  
  // facturasPdf mezcla las ya guardadas ({ id_documento, name, url }) con las nuevas (File).
  const [files, setFiles] = useState({ facturasPdf: [], ticketJpg: null });

  const countries = [
    { value: 'MX', label: 'México' },
    { value: 'US', label: 'Estados Unidos' },
  ];

  useEffect(() => {
    const fetchExpense = async () => {
      try {
        setLoading(true);
        const fd = new FormData();
        fd.append('op', 'getGastoById');
        fd.append('id_gasto', id_gasto);

        const res = await fetch(`${apiHost}/save_expense.php`, { method: 'POST', body: fd });
        const json = await res.json();

        if (json.status !== 'success') throw new Error(json.message);

        const data = json.data;
        
        setCountry(countries.find(c => c.value === data.pais) || null);
        setExpenseDate(new Date(`${data.fecha_gasto}T00:00:00`));
        setTotalAmount(parseFloat(data.monto_total || 0).toFixed(2));
        setOriginalAmount(data.cantidad_original ?? '');
        setExchangeRate(data.tipo_cambio ?? '');

        if (Array.isArray(data.detalles)) {
            const mapped = data.detalles.map(d => ({
                id: d.id_detalle_gasto,
                expenseType: d.id_tipo_gasto || null,
                category: d.id_categoria || null,
                subcategory: d.id_subcategoria || null,
                itemDescription: d.descripcion_articulo || '',
                price: d.precio_unitario || '',
                quantity: d.cantidad_articulo || '1'
            }));
            setExpenseDetails(mapped);
        }

        const ticket = data.tickets?.find(t => t.tipo_documento?.includes('Ticket'));
        const facturas = (data.tickets || []).filter(t => t.tipo_documento?.includes('Factura'));
        setFiles({
          ticketJpg: ticket ? { id_documento: ticket.id_documento, name: ticket.nombre_original, url: ticket.url } : null,
          facturasPdf: facturas.map(f => ({ id_documento: f.id_documento, name: f.nombre_original, url: f.url })),
        });

      } catch (err) {
        Swal.fire('No se pudo completar la operación', mensajeDeError(err), 'error');
      } finally {
        setLoading(false);
      }
    };
    fetchExpense();
  }, [id_gasto, apiHost]);

  const handleDetailChange = (id, field, value) => {
    setExpenseDetails(prev => prev.map(d => {
        if (d.id !== id) return d;
        const updated = { ...d, [field]: value };
        
        if (field === 'expenseType') {
            updated.category = null;
            updated.subcategory = null;
        }
        if (field === 'category') {
          const propias = subcategories.filter(sub => String(sub.id_categoria) === String(value));
          updated.subcategory = propias.length === 1 ? propias[0].value : null;
        }
        return updated;
    }));
  };

  const handleRemoveDetail = (id) => {
      setDeletedDetails(p => [...p, id]);
      setExpenseDetails(p => p.filter(d => d.id !== id));
  };

  const handleAddDetail = () => {
      setExpenseDetails(p => [...p, {
          id: `new-${Date.now()}`,
          expenseType: null, category: null, subcategory: null,
          itemDescription: '', price: '', quantity: '1'
      }]);
  };

  const handleFileChange = (type, e) => {
      if (e.target.files[0]) setFiles(p => ({ ...p, [type]: e.target.files[0] }));
  };

  const handleRemoveFile = (type) => {
      if (files[type]?.id_documento) setDeletedFiles(p => [...p, files[type].id_documento]);
      setFiles(p => ({ ...p, [type]: null }));
  };

  const handleAddFacturas = (e) => {
      const nuevas = Array.from(e.target.files || []);
      e.target.value = ''; // permite volver a elegir el mismo archivo después de quitarlo
      const pdfs = nuevas.filter(f => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'));
      if (pdfs.length < nuevas.length) Swal.fire('Archivo no válido', 'Solo se pueden adjuntar facturas en PDF.', 'warning');
      if (pdfs.length) setFiles(p => ({ ...p, facturasPdf: [...p.facturasPdf, ...pdfs] }));
  };

  const handleRemoveFactura = (index) => {
      const factura = files.facturasPdf[index];
      if (factura?.id_documento) setDeletedFiles(p => [...p, factura.id_documento]);
      setFiles(p => ({ ...p, facturasPdf: p.facturasPdf.filter((_, i) => i !== index) }));
  };

  const esMXN = country?.value === 'MX';

  const tasaValida = valorNumerico(exchangeRate) > 0;
  const faltaTasa = esMXN && !tasaValida;
  const fechaISO = expenseDate instanceof Date && !isNaN(expenseDate)
    ? `${expenseDate.getFullYear()}-${String(expenseDate.getMonth() + 1).padStart(2, '0')}-${String(expenseDate.getDate()).padStart(2, '0')}`
    : null;
  const traerTasaDelGasto = () => fetchExchangeRate(fechaISO);

  const handleCountryChange = (opt) => {
    setCountry(opt);
    if (opt?.value === 'MX' && !tasaValida) fetchExchangeRate(fechaISO);
  };

  useEffect(() => {
    const amount = valorNumerico(originalAmount);
    if (!amount) return;
    if (esMXN) {
      const rate = valorNumerico(exchangeRate);
      if (!rate) return;
      setTotalAmount((amount / rate).toFixed(2));
    } else {
      setTotalAmount(amount.toFixed(2));
    }
  }, [originalAmount, exchangeRate, esMXN]);

  const detailsSum = useMemo(() => expenseDetails.reduce((acc, d) => {
      const p = valorNumerico(d.price);
      const q = valorNumerico(d.quantity);
      return acc + p * q;
  }, 0), [expenseDetails]);

  const { contenedor, errores, faltan, hayErrores } = useRevision(erroresDeEdicion({
    pais: country?.value, fecha: expenseDate, montoOriginal: originalAmount, tipoCambio: exchangeRate, total: totalAmount, renglones: expenseDetails,
  }));

  const handleSubmit = async () => {
      if (hayErrores()) return;
      setSaving(true);
      try {
        const fd = new FormData();
        fd.append("op", "updateExpense");
        fd.append("id_gasto", id_gasto);
        fd.append("pais", country?.value || '');
        fd.append("fecha_gasto", fechaISOLocal(expenseDate));
        fd.append("moneda", esMXN ? 'MXN' : 'USD');
        fd.append("monto_total", totalAmount);
        // El backend solo escribe las columnas que recibe: omitir las vacías
        // evita borrar lo que ya tenía el gasto.
        if (originalAmount !== '' && originalAmount !== null) fd.append("cantidad_original", originalAmount);
        if (esMXN && exchangeRate) fd.append("tipo_cambio", exchangeRate);
        fd.append("id_usuario", user?.id);

        const detailsToSend = expenseDetails.map(d => ({
            id_detalle_gasto: String(d.id).startsWith('new') ? null : d.id,
            id_tipo_gasto: d.expenseType,
            descripcion_articulo: d.itemDescription,
            precio_unitario: d.price,
            cantidad_articulo: d.quantity,
            id_categoria_mantenimiento: d.category || null,
            id_subcategoria_mantenimiento: d.subcategory || null
        }));
        fd.append("detalles", JSON.stringify(detailsToSend));
        
        if (deletedDetails.length) fd.append("eliminados", JSON.stringify(deletedDetails));
        if (deletedFiles.length) fd.append("archivos_eliminados", JSON.stringify(deletedFiles));

        files.facturasPdf.filter(f => f instanceof File).forEach(f => fd.append("facturaPdf[]", f));
        if (files.ticketJpg instanceof File) fd.append("ticketJpg", files.ticketJpg);

        const res = await fetch(`${apiHost}/save_expense.php`, { method: "POST", body: fd });
        const json = await res.json();

        if (json.status === "success") {
            Swal.fire('Gasto actualizado', '', "success");
            navigate('/admin-gastos-generales');
        } else throw new Error(json.message);

      } catch (err) {
          Swal.fire('No se pudo completar la operación', mensajeDeError(err), 'error');
      } finally {
          setSaving(false);
      }
  };

  if (loading) return <FormularioCargando />;

  return (
    <Box sx={{ p: 0 }} ref={contenedor}>
      <style>{DATEPICKER_CSS}</style>

      <Stack direction="row" justifyContent="space-between" alignItems="flex-end" mb={4} flexWrap="wrap" gap={2}>
        <Box>
          <Typography variant="overline" sx={{ display: 'none' }}>
            Gastos · Edición
          </Typography>
          <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mt: 0.25 }}>
            <Typography variant="h4" component="h1" fontWeight={650} color="var(--fg)" letterSpacing="-0.02em">
              Gasto #{id_gasto}
            </Typography>
            <Chip
              size="small"
              label={esMXN ? 'MXN' : 'USD'}
              sx={{
                height: 22, fontWeight: 600, fontSize: '0.7rem', 
                bgcolor: esMXN ? 'var(--teal-50)' : 'var(--indigo-50)',
                color: esMXN ? 'var(--teal-700)' : 'var(--indigo-700)',
                border: `1px solid ${esMXN ? 'var(--teal-200)' : 'var(--indigo-100)'}`,
              }}
            />
          </Stack>
        </Box>

        <Stack direction="row" spacing={1.5} alignItems="center">
          <AvisoFaltan total={faltan} />
          <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)} sx={GHOST_BTN_SX}>
            Cancelar
          </Button>
          <Button
            variant="contained"
            onClick={handleSubmit}
            loading={saving}
            startIcon={<SaveIcon />}
            sx={DARK_BTN_SX}
          >
            Guardar cambios
          </Button>
        </Stack>
      </Stack>

      <Grid container spacing={3}>
        <Grid
          size={{
            xs: 12,
            md: 8
          }}>
          <Paper elevation={0} sx={{ ...CARD_SX, mb: 3 }}>
            <Typography variant="overline" sx={SECTION_LABEL_SX}>Datos generales</Typography>
            <Grid container spacing={2} sx={{ mt: 0.25 }}>
              <Grid
                size={{
                  xs: 12,
                  sm: 6,
                  md: 3
                }}>
                <FieldLabel>País</FieldLabel>
                <Select
                  value={country} onChange={handleCountryChange}
                  options={countries} styles={customSelectStyles}
                  placeholder="Seleccionar…"
                />
              </Grid>
              <Grid
                size={{
                  xs: 12,
                  sm: 6,
                  md: 3
                }}>
                <CampoValidado etiqueta="Fecha del gasto" error={errores?.campos.fecha}>
                  <DatePicker
                  selected={expenseDate}
                  onChange={setExpenseDate}
                  dateFormat="dd/MM/yyyy"
                  className="expense-datepicker"
                  wrapperClassName="expense-datepicker-wrapper"
                  popperClassName="expense-datepicker-popper"
                    ariaInvalid={errores?.campos.fecha ? 'true' : undefined}
                  />
                </CampoValidado>
              </Grid>
              <Grid
                size={{
                  xs: 12,
                  sm: 6,
                  md: 3
                }}>
                <CampoNumero
                  etiqueta={`Monto original (${esMXN ? 'MXN' : 'USD'})`} value={originalAmount} decimales={2}
                  onChange={setOriginalAmount}
                  placeholder="Sin registrar"
                  InputProps={{ sx: { borderRadius: 2 } }}
                />
              </Grid>
              {esMXN && (
                <Grid
                  size={{
                    xs: 12,
                    sm: 6,
                    md: 3
                  }}>
                  <CampoNumero
                    etiqueta="Tipo de cambio" value={exchangeRate}
                    onChange={setExchangeRate}
                    error={faltaTasa ? 'Requerido para convertir a dólares' : null}
                    InputProps={{
                      sx: { borderRadius: 2 },
                      endAdornment: (
                        <Tooltip title={`Traer la tasa del ${expenseDate?.toLocaleDateString?.('es-MX') || 'día del gasto'}`}>
                          <Button
                            size="small"
                            onClick={traerTasaDelGasto}
                            sx={{ textTransform: 'none', fontWeight: 600, minWidth: 0, px: 1, color: 'var(--fg-2)' }}
                          >
                            Buscar
                          </Button>
                        </Tooltip>
                      ),
                    }}
                  />
                </Grid>
              )}
              <Grid
                size={{
                  xs: 12,
                  sm: 6,
                  md: 3
                }}>
                <CampoNumero
                  etiqueta="Total (USD)" value={totalAmount} decimales={2}
                  onChange={setTotalAmount}
                  InputProps={{ sx: { borderRadius: 2 } }}
                />
              </Grid>
            </Grid>
            {esMXN && (
              faltaTasa ? (
                <Typography variant="caption" sx={{ display: 'block', mt: 2, color: 'var(--red-700)', fontWeight: 600 }}>
                  Sin tipo de cambio no se puede convertir a dólares: el Total (USD) que ves es el monto en pesos, no una conversión. Pulsa &quot;Buscar&quot; para traer la tasa de la fecha del gasto, o escríbela.
                </Typography>
              ) : (
                <Typography variant="caption" color="var(--fg-subtle)" sx={{ display: 'block', mt: 2 }}>
                  El total en USD se recalcula al cambiar el monto original o el tipo de cambio. También puede editarse.
                </Typography>
              )
            )}
          </Paper>

          <Paper elevation={0} sx={CARD_SX}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
              <Box>
                <Typography variant="overline" sx={SECTION_LABEL_SX}>Conceptos</Typography>
                <Typography variant="body2" color="var(--fg-subtle)">
                  {expenseDetails.length} concepto{expenseDetails.length === 1 ? '' : 's'} en este gasto
                </Typography>
              </Box>
              <Button size="small" variant="outlined" startIcon={<AddIcon />} onClick={handleAddDetail} sx={{ ...GHOST_BTN_SX, py: 0.75 }}>
                Agregar
              </Button>
            </Stack>

            {expenseDetails.length === 0 ? (
              <Box sx={{
                py: 6, textAlign: 'center', borderRadius: 2, border: '1px dashed var(--line-strong)', bgcolor: 'var(--surface-2)',
              }}>
                <ReceiptLongOutlinedIcon sx={{ fontSize: 28, color: 'var(--fg-faint)' }} />
                <Typography variant="body2" color="var(--fg-subtle)" fontWeight={600} sx={{ mt: 1 }}>
                  Este gasto no tiene conceptos.
                </Typography>
                <Typography variant="caption" color="var(--fg-subtle)">Agrega al menos uno para guardar.</Typography>
              </Box>
            ) : (
              <Stack spacing={2}>
                <ListaViva>
                  {expenseDetails.map((detail, index) => {
                    const relevantCategories = maintenanceCategories.filter(c => String(c.id_tipo_gasto) === String(detail.expenseType));
                    const hasCategories = relevantCategories.length > 0;

                    const relevantSubs = subcategories.filter(s => String(s.id_categoria) === String(detail.category));
                    const hasSubcategories = relevantSubs.length > 0;

                    let mdSelectSize = 12;
                    if (hasCategories && hasSubcategories) mdSelectSize = 4;
                    else if (hasCategories) mdSelectSize = 6;

                    const lineTotal = valorNumerico(detail.price) * valorNumerico(detail.quantity);

                    return (
                      <Paper
                        key={detail.id}
                        elevation={0}
                        sx={{ p: 2.5, borderRadius: 2, border: '1px solid var(--line)', bgcolor: 'var(--surface-2)' }}
                      >
                        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                          <Stack direction="row" alignItems="center" spacing={1}>
                            <Box sx={{
                              width: 22, height: 22, borderRadius: '50%', bgcolor: 'var(--accion)', color: '#fff',
                              fontSize: '0.7rem', fontWeight: 600,
                              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                            }}>
                              {index + 1}
                            </Box>
                            <Typography variant="caption" sx={SECTION_LABEL_SX}>Concepto</Typography>
                          </Stack>
                          <Stack direction="row" alignItems="center" spacing={1}>
                            <Typography variant="body2" fontWeight={600} color="var(--fg)">
                              {money(lineTotal)}
                            </Typography>
                            <Tooltip title="Eliminar concepto">
                              <IconButton
                                size="small"
                                onClick={() => handleRemoveDetail(detail.id)}
                                sx={{ color: 'var(--fg-subtle)', '&:hover': { color: 'var(--red-600)', bgcolor: 'var(--red-50)' } }}
                              >
                                <DeleteOutlineIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </Stack>
                        </Stack>

                        <Divider sx={{ borderColor: 'var(--line)', mb: 2 }} />

                        <Grid container spacing={2}>
                          <Grid
                            size={{
                              xs: 12,
                              md: mdSelectSize
                            }}>
                            <FieldLabel>Tipo de gasto</FieldLabel>
                            <Select 
                              options={expenseTypes} 
                              value={expenseTypes.find(t => String(t.value) === String(detail.expenseType)) || null}
                              onChange={opt => handleDetailChange(detail.id, 'expenseType', opt?.value)}
                              styles={customSelectStyles}
                              isLoading={typesLoading}
                              placeholder="Seleccionar…"
                            />
                          </Grid>
                        
                          {hasCategories && (
                            <Grid
                              size={{
                                xs: 12,
                                md: mdSelectSize
                              }}>
                              <FieldLabel>Categoría</FieldLabel>
                              <Select 
                                options={relevantCategories}
                                value={relevantCategories.find(c => c.value === detail.category) || null}
                                onChange={opt => handleDetailChange(detail.id, 'category', opt?.value)}
                                styles={customSelectStyles}
                                isLoading={catLoading}
                                placeholder="Seleccionar…"
                              />
                            </Grid>
                          )}

                          {hasSubcategories && (
                            <Grid
                              size={{
                                xs: 12,
                                md: mdSelectSize
                              }}>
                              <FieldLabel>Subcategoría</FieldLabel>
                              <Select 
                                options={relevantSubs}
                                value={relevantSubs.find(s => s.value === detail.subcategory) || null}
                                onChange={opt => handleDetailChange(detail.id, 'subcategory', opt?.value)}
                                styles={customSelectStyles}
                                isDisabled={!detail.category}
                                isLoading={subLoading}
                                placeholder="Seleccionar…"
                              />
                            </Grid>
                          )}

                          <Grid
                            size={{
                              xs: 12,
                              md: 8
                            }}>
                            <FieldLabel>Descripción</FieldLabel>
                            <TextField
                              fullWidth size="small" placeholder="Descripción del artículo o servicio"
                              value={detail.itemDescription}
                              onChange={e => handleDetailChange(detail.id, 'itemDescription', e.target.value)}
                              InputProps={{ sx: { borderRadius: 2, bgcolor: 'var(--surface)' } }}
                            />
                          </Grid>
                          <Grid
                            size={{
                              xs: 6,
                              md: 2
                            }}>
                            <CampoNumero
                              etiqueta="Precio" decimales={2}
                              value={detail.price}
                              onChange={valor => handleDetailChange(detail.id, 'price', valor)}
                              InputProps={{ sx: { borderRadius: 2, bgcolor: 'var(--surface)' } }}
                            />
                          </Grid>
                          <Grid
                            size={{
                              xs: 6,
                              md: 2
                            }}>
                            <CampoNumero
                              etiqueta="Cantidad" decimales={0}
                              value={detail.quantity}
                              onChange={valor => handleDetailChange(detail.id, 'quantity', valor)}
                              InputProps={{ sx: { borderRadius: 2, bgcolor: 'var(--surface)' } }}
                            />
                          </Grid>
                        </Grid>
                      </Paper>
                    );
                  })}
                </ListaViva>
              </Stack>
            )}
          </Paper>
        </Grid>

        <Grid
          size={{
            xs: 12,
            md: 4
          }}>
          <Box sx={{ position: 'sticky', top: 24 }}>
            <Paper elevation={0} sx={{ ...CARD_SX, mb: 3 }}>
              <Typography variant="overline" sx={SECTION_LABEL_SX}>Resumen</Typography>

              <Typography variant="h3" fontWeight={650} color="var(--fg)" letterSpacing="-0.03em" sx={{ mt: 1 }}>
                {money(totalAmount)}
              </Typography>
              <Typography variant="caption" color="var(--fg-subtle)">Total capturado (USD)</Typography>

              <Divider sx={{ borderColor: 'var(--line)', my: 2 }} />

              <Stack spacing={1.25}>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="var(--fg-subtle)">País</Typography>
                  <Typography variant="body2" fontWeight={600} color="var(--fg)">{country?.label || '—'}</Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="var(--fg-subtle)">Fecha del gasto</Typography>
                  <Typography variant="body2" fontWeight={600} color="var(--fg)">{fechaCorta(fechaISOLocal(expenseDate))}</Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="var(--fg-subtle)">Monto original</Typography>
                  <Typography variant="body2" fontWeight={600} color={originalAmount === '' ? 'var(--fg-faint)' : 'var(--fg)'}>
                    {originalAmount === ''
                      ? 'Sin registrar'
                      : `${new Intl.NumberFormat('en-US', { minimumFractionDigits: 2 }).format(Number(originalAmount) || 0)} ${esMXN ? 'MXN' : 'USD'}`}
                  </Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="var(--fg-subtle)">Conceptos</Typography>
                  <Typography variant="body2" fontWeight={600} color="var(--fg)">{expenseDetails.length}</Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="var(--fg-subtle)">Suma de conceptos</Typography>
                  <Typography variant="body2" fontWeight={600} color="var(--fg)">
                    {new Intl.NumberFormat('en-US', { minimumFractionDigits: 2 }).format(detailsSum)}
                  </Typography>
                </Stack>
              </Stack>

              {esMXN && (
                <Typography variant="caption" color="var(--fg-subtle)" sx={{ display: 'block', mt: 2 }}>
                  Gasto capturado en pesos: los conceptos están en MXN y el total en USD.
                </Typography>
              )}
            </Paper>

            <Paper elevation={0} sx={CARD_SX}>
              <Typography variant="overline" sx={SECTION_LABEL_SX}>Documentos</Typography>

              <Box sx={{ mt: 1.5, mb: 3 }}>
                <FieldLabel>Facturas (PDF)</FieldLabel>
                <Stack spacing={1}>
                  {files.facturasPdf.map((f, i) => (
                    <Paper
                      key={f.id_documento ?? `nueva-${f.name}-${f.lastModified}-${i}`}
                      elevation={0}
                      sx={{ p: 1.25, borderRadius: 2, border: '1px solid var(--line)', bgcolor: 'var(--surface-2)', display: 'flex', alignItems: 'center', gap: 1 }}
                    >
                      <InsertDriveFileOutlinedIcon sx={{ fontSize: 20, color: 'var(--fg-subtle)' }} />
                      <Typography variant="caption" noWrap sx={{ flexGrow: 1, color: 'var(--fg-2)' }} title={f.name}>
                        {f.name || 'Archivo actual'}
                      </Typography>
                      {f.url && (
                        <Button size="small" href={f.url} target="_blank" rel="noopener noreferrer"
                          sx={{ textTransform: 'none', fontWeight: 600, color: 'var(--fg-2)', minWidth: 0 }}>
                          Ver
                        </Button>
                      )}
                      <Tooltip title="Quitar archivo">
                        <IconButton size="small" onClick={() => handleRemoveFactura(i)}
                          sx={{ color: 'var(--fg-subtle)', '&:hover': { color: 'var(--red-600)', bgcolor: 'var(--red-50)' } }}>
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Paper>
                  ))}
                  <Button variant="outlined" component="label" fullWidth startIcon={<AttachFileIcon />} sx={GHOST_BTN_SX}>
                    {files.facturasPdf.length ? 'Agregar otra factura (PDF)' : 'Subir PDF'}
                    <input hidden type="file" accept="application/pdf" multiple onChange={handleAddFacturas} />
                  </Button>
                </Stack>
              </Box>

              <Box>
                <FieldLabel>Ticket (Imagen o PDF)</FieldLabel>
                {files.ticketJpg ? (() => {
                  const ticketUrl = files.ticketJpg.url || (files.ticketJpg instanceof File ? URL.createObjectURL(files.ticketJpg) : '');
                  const ticketIsImage = files.ticketJpg instanceof File
                    ? files.ticketJpg.type?.startsWith('image/')
                    : isImageUrl(ticketUrl);
                  return (
                    <Paper elevation={0} sx={{ p: 1.25, borderRadius: 2, border: '1px solid var(--line)', bgcolor: 'var(--surface-2)' }}>
                      {ticketIsImage ? (
                        <PhotoProvider>
                          <PhotoView src={ticketUrl}>
                            <img
                              src={ticketUrl}
                              alt="ticket"
                              style={{ width: '100%', height: 160, objectFit: 'cover', borderRadius: 8, cursor: 'zoom-in', display: 'block' }}
                            />
                          </PhotoView>
                        </PhotoProvider>
                      ) : (
                        <Box sx={{
                          height: 160, display: 'flex', flexDirection: 'column', alignItems: 'center',
                          justifyContent: 'center', gap: 1, bgcolor: 'var(--surface)', borderRadius: '4px', border: '1px dashed var(--line-strong)',
                        }}>
                          <InsertDriveFileOutlinedIcon sx={{ fontSize: 30, color: 'var(--fg-subtle)' }} />
                          <Typography variant="caption" color="var(--fg-subtle)" noWrap sx={{ maxWidth: '90%' }}>
                            {files.ticketJpg.name || 'Documento'}
                          </Typography>
                          {ticketUrl && (
                            <Button size="small" href={ticketUrl} target="_blank" rel="noopener noreferrer"
                              sx={{ textTransform: 'none', fontWeight: 600, color: 'var(--fg-2)' }}>
                              Ver documento
                            </Button>
                          )}
                        </Box>
                      )}
                      <Button
                        size="small" fullWidth onClick={() => handleRemoveFile('ticketJpg')}
                        startIcon={<DeleteOutlineIcon fontSize="small" />}
                        sx={{ mt: 1, textTransform: 'none', fontWeight: 600, color: 'var(--fg-subtle)', '&:hover': { color: 'var(--red-600)', bgcolor: 'var(--red-50)' } }}
                      >
                        Quitar
                      </Button>
                    </Paper>
                  );
                })() : (
                  <Button variant="outlined" component="label" fullWidth startIcon={<AttachFileIcon />} sx={GHOST_BTN_SX}>
                    Subir ticket
                    <input hidden type="file" accept="image/*" onChange={e => handleFileChange('ticketJpg', e)} />
                  </Button>
                )}
              </Box>
            </Paper>
          </Box>
        </Grid>
      </Grid>
    </Box>
  );
};

export default ExpenseEdit;
