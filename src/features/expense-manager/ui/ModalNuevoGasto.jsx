import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Box,
  Paper,
  Typography,
  Grid,
  Stack,
  TextField,
  Button,
  IconButton,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
  Tooltip,
  Alert,
} from '../../../shared/ui/piezas'; 
import {
  DeleteOutline as DeleteOutlineIcon,
  Add as AddIcon,
  ReceiptLongOutlined as ReceiptLongOutlinedIcon,
  Save as SaveIcon,
  AttachFile as AttachFileIcon,
  Close as CloseIcon,
} from '../../../shared/ui/iconos';

import ModalArchivo from '../../../shared/ui/ModalArchivo';

import { useAuthStore } from '../../../entities/session';
import { guardarUltimo, leerUltimo } from '../../../shared/lib/recientes';
import FieldLabel from '../../../shared/ui/FieldLabel';
import {
    SECTION_LABEL_SX, CARD_SX, DARK_BTN_SX, GHOST_BTN_SX, INPUT_SX,
    DATEPICKER_CSS, money,
} from '../estilos';
import { COLOR } from '../../../shared/ui/tokens';
import { archivosDelEvento, GRUPOS_ARCHIVO } from '../../../shared/security';
import { fechaCorta } from '../../../shared/lib/fechas';
import { nuevaClaveEnvio } from '../../../shared/lib/claveEnvio';
import { valorNumerico } from '../../../shared/lib/numeros';
import { irAlPrimerError } from '../../../shared/lib/primerError';
import { Selector, SelectorBusqueda, CampoFecha, CampoNumero, CampoValidado, aTextoFecha, confirmarFechaFutura, notify } from '../../../shared/ui';
import {
    TIPO_GASTO_MANTENIMIENTO, capturarGasto, erroresDeCaptura, useFetchCategories, useFetchExchangeRate, useFetchExpenseTypes, useFetchSubcategories,
} from '../../../entities/expense';
import {
    FUERA_DE_ORDEN, REGISTRO, destinoDeConcepto, faltanteDeOrden, ordenVacia,
} from '../../../entities/service-order';
import { useCrearOrdenDeGasto } from '../model/useCrearOrdenDeGasto';
import { OrdenDesdeGasto } from './OrdenDesdeGasto';
import { mensajeDeError } from '../../../shared/api'
import { ListaViva } from '../../../shared/ui/ListaViva';
import { palomear } from '../../../shared/ui/animar';

const REGISTROS = [
    { valor: REGISTRO.NORMAL, etiqueta: 'Gasto normal' },
    { valor: REGISTRO.CON_ORDEN, etiqueta: 'Con orden de servicio' },
];

const esMantenimiento = (detalle) => String(detalle.expenseType) === String(TIPO_GASTO_MANTENIMIENTO);

const PAISES = [{ value: 'MX', label: 'México' }, { value: 'US', label: 'Estados Unidos' }];

const ultimoPais = () => PAISES.find(({ value }) => value === leerUltimo('pais_gasto', ['MX', 'US'])) ?? null;

/**
 * Alta de un gasto general, con sus renglones y sus archivos.
 *
 * Un gasto es una factura o un ticket: una fecha, un país, una moneda y uno o
 * varios renglones, cada uno con su tipo, categoría y subcategoría. Los
 * capturados en México se guardan en pesos y en su equivalente en dólares al
 * tipo de cambio del día.
 *
 * Con conceptos de Mantenimiento se puede levantar también su orden de servicio. Va
 * después del gasto: si la orden falla, el modal se queda abierto para reintentar solo
 * la orden, sin duplicar el gasto.
 *
 * @param {object} props Propiedades del componente.
 * @param {boolean} props.open Si el modal se muestra.
 * @param {Function} props.onClose Cierra el modal.
 * @param {Function} props.onSuccess Se llama al guardar, para refrescar la tabla.
 * @param {boolean} [props.puedeSeguirPendiente] Si el servidor sabe dejar abierta una pendiente con otro texto.
 * @returns {object} El modal renderizado.
 */
const ExpenseModal = ({ open, onClose, onSuccess, puedeSeguirPendiente = false }) => {
    const { user } = useAuthStore();
    const id = user?.id;
    const [country, setCountry] = useState(null);
    const [paisSugerido, setPaisSugerido] = useState(false);
    const [expenseDate, setExpenseDate] = useState(new Date());
    const [ticketDate, setTicketDate] = useState(new Date()); 
    const [totalAmount, setTotalAmount] = useState('0.00');
    const [originalAmount, setOriginalAmount] = useState('');
    
    const { exchangeRate, setExchangeRate, fetchExchangeRate } = useFetchExchangeRate();
    const [expenseDetails, setExpenseDetails] = useState([]);
    
    const { expenseTypes, loading: typesLoading } = useFetchExpenseTypes();
    const { maintenanceCategories, loading: catLoading } = useFetchCategories();
    const { subcategories, loading: subLoading } = useFetchSubcategories();

    const [modalState, setModalState] = useState({ isOpen: false, fileType: null });
    const [files, setFiles] = useState({ facturasPdf: [], ticketJpg: null });
    const [saving, setSaving] = useState(false);
    const [registro, setRegistro] = useState(REGISTRO.NORMAL);
    const [orden, setOrden] = useState(() => ordenVacia(aTextoFecha(new Date())));
    const [gastoGuardado, setGastoGuardado] = useState(null);
    const [errorOrden, setErrorOrden] = useState(null);
    const avisoOrden = useRef(null);
    const [intentos, setIntentos] = useState(0);
    const formulario = useRef(null);
    const claveEnvio = useRef(nuevaClaveEnvio());

    useEffect(() => {
        if (intentos > 0) irAlPrimerError(formulario.current);
    }, [intentos]);
    const { mutateAsync: crearOrden } = useCrearOrdenDeGasto();
    const esDeMantenimiento = expenseDetails.some(esMantenimiento);
    const conOrden = esDeMantenimiento && registro === REGISTRO.CON_ORDEN;

    useEffect(() => {
        if (errorOrden) avisoOrden.current?.scrollIntoView({ block: 'nearest' });
    }, [errorOrden]);

    const conceptosOrden = useMemo(() => expenseDetails.map(d => ({
        id: d.id,
        descripcion: d.itemDescription,
        cantidad: d.quantity,
        precio: d.price,
        categoria: maintenanceCategories.find(c => String(c.value) === String(d.category))?.label || null,
        esMantenimiento: esMantenimiento(d),
    })), [expenseDetails, maintenanceCategories]);

    const resetForm = useCallback(() => {
        const anterior = ultimoPais();
        setCountry(anterior);
        setPaisSugerido(Boolean(anterior));
        setExpenseDate(new Date()); 
        setTicketDate(new Date());
        setTotalAmount('0.00');
        setOriginalAmount(''); 
        setExchangeRate(''); 
        setExpenseDetails([]);
        setFiles({ facturasPdf: [], ticketJpg: null });
        setRegistro(REGISTRO.NORMAL);
        setOrden(ordenVacia(aTextoFecha(new Date())));
        setGastoGuardado(null);
        setErrorOrden(null);
        setIntentos(0);
        claveEnvio.current = nuevaClaveEnvio();
    }, [setExchangeRate]); 

    useEffect(() => {
        if (open) {
            resetForm();
        }
    }, [open, resetForm]);

    const handleAddDetail = useCallback(() => {
        setExpenseDetails(prev => [...prev, {
            id: Date.now(), 
            expenseType: null, 
            category: null, 
            subcategory: null,
            itemId: null, 
            price: '', 
            quantity: '1', 
            itemDescription: ''
        }]);
    }, []);

    const handleRemoveDetail = useCallback((id) => {
        setExpenseDetails(p => p.filter(d => d.id !== id));
    }, []);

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

    const handleSaveFromModal = (data) => {
        if (modalState.fileType) {
            setFiles(prev => ({ ...prev, [modalState.fileType]: data.file }));
        }
        setModalState({ isOpen: false, fileType: null });
    };

    const handleRemoveFile = (type) => {
        setFiles(prev => ({ ...prev, [type]: null }));
    };

    const handleAddFacturas = async (e) => {
        const pdfs = await archivosDelEvento(e, { grupo: GRUPOS_ARCHIVO.SOLO_PDF });
        if (pdfs.length) setFiles(prev => ({ ...prev, facturasPdf: [...prev.facturasPdf, ...pdfs] }));
    };

    const handleRemoveFactura = (index) => {
        setFiles(prev => ({ ...prev, facturasPdf: prev.facturasPdf.filter((_, i) => i !== index) }));
    };

    useEffect(() => {
        const isMX = country && country.value === 'MX';
        const rate = valorNumerico(exchangeRate);
        
        if (isMX && !rate) fetchExchangeRate();
        
        let newTotal = 0;
        
        if (originalAmount) {
            const original = valorNumerico(originalAmount);
            if (!isMX) {
                newTotal = original;
            } else {
                newTotal = rate ? original / rate : 0;
            }
        } else {
            newTotal = expenseDetails.reduce((sum, item) => {
                return sum + valorNumerico(item.price) * valorNumerico(item.quantity);
            }, 0);
        }
        
        setTotalAmount(newTotal.toFixed(2));
    }, [country, originalAmount, exchangeRate, expenseDetails, fetchExchangeRate]);

    const cambiarFechaTicket = (fecha) => {
        const anterior = aTextoFecha(ticketDate);
        setTicketDate(fecha);
        setOrden(prev => (prev.fecha === anterior ? { ...prev, fecha: aTextoFecha(fecha) || '' } : prev));
    };

    const guardarOrden = async (idGasto) => {
        setErrorOrden(null);
        try {
            const { id_orden: idOrden } = await crearOrden({ orden, conceptos: conceptosOrden, idGasto, usuarioId: id });
            await palomear();
            notify.discreto(`Gasto #${idGasto} guardado con la orden #${idOrden}`, 'success');
            onSuccess();
        } catch (err) {
            setGastoGuardado(idGasto);
            setErrorOrden(mensajeDeError(err));
        }
    };

    const reintentarOrden = async () => {
        const falta = faltanteDeOrden(orden, conceptosOrden);
        if (falta) { setErrorOrden(falta); return; }
        setSaving(true);
        await guardarOrden(gastoGuardado);
        setSaving(false);
    };

    const revision = erroresDeCaptura({
        pais: country?.value,
        fechaTicket: ticketDate,
        fechaContable: expenseDate,
        montoOriginal: originalAmount,
        tipoCambio: exchangeRate,
        renglones: expenseDetails,
        faltaOrden: conOrden ? faltanteDeOrden(orden, conceptosOrden) : null,
    });
    const errores = intentos > 0 ? revision : { campos: {}, renglones: {}, total: 0 };

    const cerrar = gastoGuardado ? onSuccess : onClose;

    const handleSaveExpense = async (e) => {
        e.preventDefault();
        
        if (revision.total > 0) {
            setIntentos(n => n + 1);
            return;
        }

        const fechaRevisada = await confirmarFechaFutura([
            { etiqueta: 'Fecha de ticket', fecha: ticketDate },
            { etiqueta: 'Fecha contable', fecha: expenseDate },
        ]);
        if (!fechaRevisada) return;

        setSaving(true);
        
        const isMX = country && country.value === 'MX';
        const generales = {
            fecha_gasto: aTextoFecha(expenseDate),
            fecha_ticket: aTextoFecha(ticketDate),
            pais: country?.value,
            moneda: isMX ? 'MXN' : 'USD',
            monto_total: totalAmount,
            cantidad_original: originalAmount,
            tipo_cambio: isMX ? exchangeRate : '',
            id_usuario: id
        };
        const vaEnOrden = conceptosOrden.map(c => conOrden && destinoDeConcepto(orden, c) !== FUERA_DE_ORDEN);
        const renglones = expenseDetails.map((detail, i) => ({
            id_tipo_gasto: detail.expenseType,
            id_articulo: detail.itemId,
            descripcion_articulo: detail.itemDescription,
            cantidad_articulo: detail.quantity,
            precio_unitario: detail.price,
            id_categoria_mantenimiento: detail.category || null,
            id_subcategoria_mantenimiento: detail.subcategory || null,
            ...(vaEnOrden[i] ? { omitir_inventario: 1 } : {}),
        }));

        try {
            const { id_gasto: idGasto, ya_existia: yaExistia } = await capturarGasto({
                generales, renglones, facturas: files.facturasPdf, ticket: files.ticketJpg,
                omitirInventario: conOrden && vaEnOrden.every(Boolean), claveEnvio: claveEnvio.current,
            });
            guardarUltimo('pais_gasto', country?.value);
            if (conOrden) {
                await guardarOrden(idGasto);
                return;
            }
            await palomear();
            notify.discreto(yaExistia ? 'El gasto ya estaba guardado; no se duplicó' : 'Gasto guardado', 'success');
            onSuccess();
        } catch (err) {
            notify.error(mensajeDeError(err));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Dialog
            open={open}
            onClose={(_evento, motivo) => { if (!saving && !(conOrden && motivo === 'backdropClick')) cerrar(); }}
            maxWidth="lg"
            fullWidth
            scroll="paper"
            PaperProps={{ sx: { borderRadius: 3, overflow: 'hidden' } }}
        >
            <style>{DATEPICKER_CSS}</style>

            <DialogTitle sx={{ bgcolor: COLOR.BLANCO, borderBottom: `1px solid ${COLOR.BORDE}`, px: { xs: 2, md: 4 }, py: 2.5 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                    <Box>
                        <Typography variant="overline" sx={{ ...SECTION_LABEL_SX, fontSize: '0.7rem', lineHeight: 1 }}>
                            Gastos · Nuevo
                        </Typography>
                        <Typography variant="h5" fontWeight={650} color={COLOR.TINTA} letterSpacing="-0.02em" sx={{ mt: 0.25 }}>
                            Nuevo gasto
                        </Typography>
                    </Box>
                    <IconButton aria-label="Cerrar" onClick={cerrar} sx={{ color: COLOR.APAGADO }} disabled={saving}>
                        <CloseIcon />
                    </IconButton>
                </Stack>
            </DialogTitle>

            <DialogContent ref={formulario} sx={{ bgcolor: COLOR.LIENZO, p: { xs: 2, md: 4 } }}>
                {gastoGuardado ? (
                    <Stack spacing={2}>
                        <Box ref={avisoOrden}>
                            <Alert severity="warning" sx={{ mb: 2 }}>
                                El gasto #{gastoGuardado} ya se guardó, pero la orden de servicio no. Corrige y reintenta; el gasto no se duplica.
                            </Alert>
                            {errorOrden && <Alert severity="error">{errorOrden}</Alert>}
                        </Box>
                        <OrdenDesdeGasto
                            orden={orden} onCambiar={setOrden} conceptos={conceptosOrden} esMXN={country?.value === 'MX'}
                            puedeSeguir={puedeSeguirPendiente} disabled={saving}
                        />
                    </Stack>
                ) : (
                <Grid container spacing={3}>
                    <Grid
                        size={{
                            xs: 12,
                            md: 8
                        }}>
                        
                        <Paper sx={{ ...CARD_SX, mb: 3 }} elevation={0}>
                            <Typography variant="overline" sx={SECTION_LABEL_SX}>Datos generales</Typography>
                            <Grid container spacing={2} sx={{ mt: 0.25 }}>
                                <Grid
                                    size={{
                                        xs: 12,
                                        md: 4
                                    }}>
                                    <CampoValidado etiqueta="País" error={errores.campos.pais}>
                                        <SelectorBusqueda
                                            error={Boolean(errores.campos.pais)}
                                            options={PAISES} value={country} onChange={(pais) => { setCountry(pais); setPaisSugerido(false); }}
                                            placeholder="Seleccionar…"
                                        />
                                        {paisSugerido && <p className="mt-1 mb-0 text-xs text-fg-muted">El mismo de tu último gasto. Cámbialo si no corresponde.</p>}
                                    </CampoValidado>
                                </Grid>
                                <Grid
                                    size={{
                                        xs: 12,
                                        md: 4
                                    }}>
                                    <CampoValidado etiqueta="Fecha de ticket" error={errores.campos.fechaTicket}>
                                        <CampoFecha
                                            error={Boolean(errores.campos.fechaTicket)} value={ticketDate} onChange={cambiarFechaTicket}
                                        />
                                    </CampoValidado>
                                </Grid>
                                <Grid
                                    size={{
                                        xs: 12,
                                        md: 4
                                    }}>
                                    <CampoValidado etiqueta="Fecha contable" error={errores.campos.fechaContable}>
                                        <CampoFecha
                                            error={Boolean(errores.campos.fechaContable)} value={expenseDate} onChange={setExpenseDate}
                                        />
                                    </CampoValidado>
                                </Grid>

                                <Grid
                                    size={{
                                        xs: 12,
                                        md: 4
                                    }}>
                                    <CampoNumero etiqueta={`Monto original (${country?.value === 'MX' ? 'MXN' : 'USD'})`} decimales={2} value={originalAmount} onChange={setOriginalAmount} InputProps={{ sx: INPUT_SX }} />
                                </Grid>
                                {country?.value === 'MX' && (
                                    <Grid
                                        size={{
                                            xs: 12,
                                            md: 4
                                        }}>
                                        <CampoNumero etiqueta="Tipo de cambio" value={exchangeRate} onChange={setExchangeRate} error={errores.campos.tipoCambio} InputProps={{ sx: INPUT_SX }} />
                                    </Grid>
                                )}
                                <Grid
                                    size={{
                                        xs: 12,
                                        md: 4
                                    }}>
                                    <FieldLabel>Total calculado (USD)</FieldLabel>
                                    <TextField fullWidth value={money(totalAmount)} size="small" InputProps={{ readOnly: true, sx: { ...INPUT_SX, bgcolor: COLOR.LIENZO } }} />
                                </Grid>
                            </Grid>
                        </Paper>

                        <Paper sx={CARD_SX} elevation={0}>
                            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                                <Box>
                                    <Typography variant="overline" sx={SECTION_LABEL_SX}>Conceptos</Typography>
                                    <Typography variant="body2" color={COLOR.APAGADO}>
                                        {expenseDetails.length} concepto{expenseDetails.length === 1 ? '' : 's'} en este gasto
                                    </Typography>
                                </Box>
                                <Button size="small" variant="outlined" startIcon={<AddIcon />} onClick={handleAddDetail} sx={{ ...GHOST_BTN_SX, py: 0.75 }}>
                                    Agregar
                                </Button>
                            </Stack>
                            
                            <Stack spacing={2}>
                                <ListaViva>
                                    {expenseDetails.map((detail) => {
                                        const relevantCategories = maintenanceCategories.filter(c => String(c.id_tipo_gasto) === String(detail.expenseType));
                                        const hasCategories = relevantCategories.length > 0;
                                        const relevantSubs = subcategories.filter(s => String(s.id_categoria) === String(detail.category));
                                        const hasSubcategories = relevantSubs.length > 0;

                                        let mdSelectSize = 12;
                                        if (hasCategories && hasSubcategories) mdSelectSize = 4;
                                        else if (hasCategories) mdSelectSize = 6;

                                        return (
                                            <Paper key={detail.id} elevation={0} sx={{ p: 2, bgcolor: COLOR.CABECERA, borderRadius: 2, border: `1px solid ${COLOR.BORDE}` }}>
                                                <Grid container spacing={2} alignItems="flex-start">
                                                
                                                    <Grid
                                                        size={{
                                                            xs: 12,
                                                            md: mdSelectSize
                                                        }}>
                                                        <FieldLabel>Tipo</FieldLabel>
                                                        <SelectorBusqueda
                                                            options={expenseTypes} value={expenseTypes.find(t => String(t.value) === String(detail.expenseType)) || null}
                                                            onChange={opt => handleDetailChange(detail.id, 'expenseType', opt?.value)}
                                                            isLoading={typesLoading} placeholder="Tipo…"
                                                        />
                                                    </Grid>
                                                
                                                    {hasCategories && (
                                                        <Grid
                                                            size={{
                                                                xs: 12,
                                                                md: mdSelectSize
                                                            }}>
                                                            <FieldLabel>Categoría</FieldLabel>
                                                            <SelectorBusqueda
                                                                options={relevantCategories} value={relevantCategories.find(c => c.value === detail.category) || null}
                                                                onChange={opt => handleDetailChange(detail.id, 'category', opt?.value)}
                                                                isLoading={catLoading} placeholder="Categoría…"
                                                            />
                                                        </Grid>
                                                    )}
                                                
                                                    {hasSubcategories && (
                                                        <Grid
                                                            size={{
                                                                xs: 12,
                                                                md: mdSelectSize
                                                            }}>
                                                            <CampoValidado etiqueta="Subcategoría" error={errores.renglones[detail.id]?.subcategoria}>
                                                                <SelectorBusqueda
                                                                    error={Boolean(errores.renglones[detail.id]?.subcategoria)}
                                                                    options={relevantSubs} value={relevantSubs.find(s => s.value === detail.subcategory) || null}
                                                                    onChange={opt => handleDetailChange(detail.id, 'subcategory', opt?.value)}
                                                                    isDisabled={!detail.category} isLoading={subLoading} placeholder="Subcategoría…"
                                                                />
                                                            </CampoValidado>
                                                        </Grid>
                                                    )}

                                                    <Grid
                                                        size={{
                                                            xs: 12,
                                                            md: 6
                                                        }}>
                                                        <FieldLabel>Descripción</FieldLabel>
                                                        <TextField fullWidth size="small" value={detail.itemDescription} onChange={e => handleDetailChange(detail.id, 'itemDescription', e.target.value)} InputProps={{ sx: INPUT_SX }} />
                                                    </Grid>
                                                    <Grid
                                                        size={{
                                                            xs: 6,
                                                            md: 2
                                                        }}>
                                                        <CampoNumero etiqueta="Precio Unit." decimales={2} value={detail.price} onChange={valor => handleDetailChange(detail.id, 'price', valor)} InputProps={{ sx: INPUT_SX }} />
                                                    </Grid>
                                                    <Grid
                                                        size={{
                                                            xs: 6,
                                                            md: 2
                                                        }}>
                                                        <CampoNumero etiqueta="Cant." value={detail.quantity} onChange={valor => handleDetailChange(detail.id, 'quantity', valor)} InputProps={{ sx: INPUT_SX }} />
                                                    </Grid>
                                                    <Grid
                                                        display="flex"
                                                        justifyContent="flex-end"
                                                        alignItems="center"
                                                        sx={{ pt: { md: 2.5 } }}
                                                        size={{
                                                            xs: 12,
                                                            md: 2
                                                        }}>
                                                        <Tooltip title="Quitar concepto">
                                                            <IconButton
                                                                onClick={() => handleRemoveDetail(detail.id)}
                                                                sx={{
                                                                    color: COLOR.PELIGRO, border: `1px solid ${COLOR.PELIGRO_BORDE}`, borderRadius: 1.5,
                                                                    '&:hover': { bgcolor: COLOR.PELIGRO_SOLIDO, color: COLOR.SOBRE_COLOR, borderColor: COLOR.PELIGRO },
                                                                }}
                                                            >
                                                                <DeleteOutlineIcon fontSize="small" />
                                                            </IconButton>
                                                        </Tooltip>
                                                    </Grid>
                                                </Grid>
                                            </Paper>
                                        );
                                    })}
                                </ListaViva>
                                {expenseDetails.length === 0 && (
                                    <Box data-error={errores.campos.conceptos ? '' : undefined} sx={{ py: 6, textAlign: 'center', borderRadius: 2, border: `1px dashed ${errores.campos.conceptos ? COLOR.PELIGRO : COLOR.BORDE_FUERTE}`, bgcolor: COLOR.CABECERA }}>
                                        <ReceiptLongOutlinedIcon sx={{ fontSize: 28, color: COLOR.BORDE_FUERTE }} />
                                        <Typography variant="body2" color={COLOR.APAGADO} fontWeight={600} sx={{ mt: 1 }}>
                                            Este gasto no tiene conceptos.
                                        </Typography>
                                        <Typography variant="caption" color={errores.campos.conceptos ? COLOR.PELIGRO : COLOR.TENUE}>Agrega al menos uno para guardar.</Typography>
                                    </Box>
                                )}
                            </Stack>
                        </Paper>

                        {esDeMantenimiento && (
                            <Paper sx={{ ...CARD_SX, mt: 3 }} elevation={0}>
                                <Typography variant="body2" fontWeight={600} color={COLOR.TEXTO} sx={{ mb: 1 }}>
                                    ¿Este gasto lleva orden de servicio?
                                </Typography>
                                <Selector valor={registro} onChange={setRegistro} opciones={REGISTROS} deshabilitado={saving} />
                            </Paper>
                        )}

                        {conOrden && (
                            <Box sx={{ mt: 3 }} data-error={errores.campos.orden ? '' : undefined}>
                                {errores.campos.orden && <Alert severity="error" sx={{ mb: 2 }}>{errores.campos.orden}</Alert>}
                                <OrdenDesdeGasto
                                    orden={orden} onCambiar={setOrden} conceptos={conceptosOrden} esMXN={country?.value === 'MX'}
                                    puedeSeguir={puedeSeguirPendiente} disabled={saving}
                                />
                            </Box>
                        )}
                    </Grid>

                    <Grid
                        size={{
                            xs: 12,
                            md: 4
                        }}>
                        <Paper sx={{ ...CARD_SX, mb: 3 }} elevation={0}>
                            <Typography variant="overline" sx={SECTION_LABEL_SX}>Resumen</Typography>

                            <Stack spacing={1} sx={{ mt: 1 }}>
                                <Stack direction="row" justifyContent="space-between">
                                    <Typography variant="body2" color={COLOR.APAGADO}>País</Typography>
                                    <Typography variant="body2" color={COLOR.TEXTO} fontWeight={600}>{country?.label || '—'}</Typography>
                                </Stack>
                                <Stack direction="row" justifyContent="space-between">
                                    <Typography variant="body2" color={COLOR.APAGADO}>Fecha de ticket</Typography>
                                    <Typography variant="body2" color={COLOR.TEXTO} fontWeight={600}>{fechaCorta(aTextoFecha(ticketDate))}</Typography>
                                </Stack>
                            </Stack>

                            <Divider sx={{ my: 2, borderColor: COLOR.RELLENO }} />

                            <Typography variant="caption" sx={{ color: COLOR.TENUE, fontWeight: 600, }}>
                                TOTAL (USD)
                            </Typography>
                            <Typography variant="h4" fontWeight={650} color={COLOR.TINTA} letterSpacing="-0.02em">
                                {money(totalAmount)}
                            </Typography>

                            <Divider sx={{ my: 2, borderColor: COLOR.RELLENO }} />

                            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
                                <Typography variant="overline" sx={SECTION_LABEL_SX}>Conceptos</Typography>
                                <Chip
                                    size="small"
                                    label={expenseDetails.length}
                                    sx={{ height: 18, fontSize: '0.72rem', fontWeight: 600, bgcolor: COLOR.BORDE, color: COLOR.TEXTO_SUAVE }}
                                />
                            </Stack>

                            {expenseDetails.length === 0 ? (
                                <Typography variant="body2" color={COLOR.TENUE}>Sin conceptos.</Typography>
                            ) : (
                                <Stack spacing={0.75}>
                                    {expenseDetails.map((d, i) => (
                                        <Stack key={d.id || i} direction="row" justifyContent="space-between" spacing={1}>
                                            <Typography variant="body2" color={COLOR.TEXTO} noWrap sx={{ maxWidth: 170 }}>
                                                {d.itemDescription || 'Concepto'}
                                            </Typography>
                                            <Typography variant="body2" color={COLOR.APAGADO}>×{d.quantity || 0}</Typography>
                                        </Stack>
                                    ))}
                                </Stack>
                            )}
                        </Paper>

                        <Paper sx={CARD_SX} elevation={0}>
                            <Typography variant="overline" sx={{ ...SECTION_LABEL_SX, display: 'block', mb: 1.5 }}>Documentos</Typography>
                            <Stack spacing={2}>
                                <Stack spacing={1}>
                                    {files.facturasPdf.map((f, i) => (
                                        <Paper key={`${f.name}-${f.lastModified}-${i}`} elevation={0} sx={{ p: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', bgcolor: COLOR.CABECERA, border: `1px solid ${COLOR.BORDE}`, borderRadius: 2 }}>
                                            <Typography variant="caption" fontWeight={600} color={COLOR.TEXTO} noWrap sx={{ maxWidth: 180 }} title={f.name}>{f.name}</Typography>
                                            <IconButton aria-label="Eliminar" size="small" onClick={() => handleRemoveFactura(i)} sx={{ color: COLOR.PELIGRO }}><DeleteOutlineIcon fontSize="small"/></IconButton>
                                        </Paper>
                                    ))}
                                    <Button variant="outlined" component="label" fullWidth startIcon={<AttachFileIcon/>} sx={GHOST_BTN_SX}>
                                        {files.facturasPdf.length ? 'Agregar otra factura (PDF)' : 'Adjuntar facturas (PDF)'}
                                        <input hidden type="file" accept="application/pdf" multiple onChange={handleAddFacturas} />
                                    </Button>
                                </Stack>

                                {files.ticketJpg ? (
                                    <Paper elevation={0} sx={{ p: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', bgcolor: COLOR.CABECERA, border: `1px solid ${COLOR.BORDE}`, borderRadius: 2 }}>
                                        <Typography variant="caption" fontWeight={600} color={COLOR.TEXTO} noWrap sx={{ maxWidth: 180 }}>{files.ticketJpg.name}</Typography>
                                        <IconButton aria-label="Eliminar" size="small" onClick={() => handleRemoveFile('ticketJpg')} sx={{ color: COLOR.PELIGRO }}><DeleteOutlineIcon fontSize="small"/></IconButton>
                                    </Paper>
                                ) : (
                                    <Button variant="outlined" fullWidth startIcon={<AttachFileIcon/>} onClick={() => setModalState({ isOpen: true, fileType: 'ticketJpg' })} sx={GHOST_BTN_SX}>
                                        Adjuntar ticket (IMG)
                                    </Button>
                                )}
                            </Stack>
                        </Paper>
                    </Grid>
                </Grid>
                )}

                <ModalArchivo
                    isOpen={modalState.isOpen}
                    onClose={() => setModalState({ isOpen: false, fileType: null })}
                    onSave={handleSaveFromModal}
                    title="Adjuntar ticket de gasto"
                    saveButtonText="Seleccionar archivo"
                    accept="image/*"
                    mostrarFechaVencimiento={false}
                />
            </DialogContent>

            <DialogActions sx={{ px: { xs: 2, md: 4 }, py: 2.5, bgcolor: COLOR.BLANCO, borderTop: `1px solid ${COLOR.BORDE}`, gap: 1 }}>
                {errores.total > 0 && !gastoGuardado && (
                    <p role="status" className="mr-auto text-sm text-(--red-700)">
                        {errores.total === 1 ? 'Falta corregir 1 dato.' : `Falta corregir ${errores.total} datos.`}
                    </p>
                )}
                <Button variant="outlined" onClick={cerrar} disabled={saving} sx={GHOST_BTN_SX}>
                    {gastoGuardado ? 'Cerrar sin orden' : 'Cancelar'}
                </Button>
                <Button
                    variant="contained"
                    onClick={gastoGuardado ? reintentarOrden : handleSaveExpense}
                    loading={saving}
                    startIcon={<SaveIcon/>}
                    sx={DARK_BTN_SX}
                >
                    {gastoGuardado ? 'Reintentar orden' : conOrden ? 'Guardar gasto y orden' : 'Guardar gasto'}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default ExpenseModal;