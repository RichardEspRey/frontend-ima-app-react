import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { 
    Box, Paper, Typography, Grid, Stack, TextField, Button, IconButton, Divider, Dialog, DialogTitle, 
    DialogContent, DialogActions, Chip, Tooltip, Alert, ToggleButton, ToggleButtonGroup
} from '@/components/ui/piezas'; 
import {
  DeleteOutline as DeleteOutlineIcon, Add as AddIcon, ReceiptLongOutlined as ReceiptLongOutlinedIcon,
  Save as SaveIcon, AttachFile as AttachFileIcon, Close as CloseIcon,
} from '../../components/ui/iconos';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import Swal from '@/components/ui/dialogo';
import { Select } from '@/components/ui/listaDesplegable';

import ModalArchivo from '../../components/ModalArchivo';

import useFetchSubcategories from '../../hooks/expense_hooks/useFetchSubcategories';
import useFetchCategories from '../../hooks/expense_hooks/useFetchCategories';
import useFetchExpenseTypes from '../../hooks/expense_hooks/useFetchExpenseTypes';
import useFetchExchangeRate from '../../hooks/useFetchExchangeRate';
import { guardarUltimo, leerUltimo } from '../../utils/recientes';
import { useAuthStore } from '../../store/useAuthStore';
import FieldLabel from '../../components/Gastos/FieldLabel';
import { CampoNumero } from '../../components/ui/campoNumero';
import { CampoValidado } from '../../components/ui/campoValidado';
import { erroresDeCaptura } from '../../utils/erroresDeCaptura';
import { fechaCorta, fechaISOLocal } from '../../utils/fechas';
import { nuevaClaveEnvio } from '../../utils/claveEnvio';
import { valorNumerico } from '../../utils/numeros';
import { irAlPrimerError } from '../../utils/primerError';
import { TIPO_GASTO_MANTENIMIENTO, crearOrdenDeGasto } from '../../services/mantenimiento';
import OrdenDesdeGasto from '../../components/Gastos/OrdenDesdeGasto';
import { FUERA_DE_ORDEN, REGISTRO, destinoDeConcepto, faltanteDeOrden, ordenVacia } from '../../utils/ordenDesdeGasto';
import {
    SECTION_LABEL_SX, CARD_SX, DARK_BTN_SX, GHOST_BTN_SX, INPUT_SX,
    customSelectStyles, DATEPICKER_CSS, money,
} from './estilosGastos';
import { mensajeDeError } from '../../utils/errores';
import { ListaViva } from '@/components/ui/listaViva';
import { palomear } from '@/components/ui/animar';

const apiHost = import.meta.env.VITE_API_HOST;

const esMantenimiento = (tipoGasto) => String(tipoGasto) === TIPO_GASTO_MANTENIMIENTO;

const PAISES = [{ value: 'MX', label: 'México' }, { value: 'US', label: 'Estados Unidos' }];

const ultimoPais = () => PAISES.find(({ value }) => value === leerUltimo('pais_gasto', ['MX', 'US'])) ?? null;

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
    const [orden, setOrden] = useState(() => ordenVacia(fechaISOLocal(new Date())));
    const [gastoGuardado, setGastoGuardado] = useState(null);
    const [errorOrden, setErrorOrden] = useState(null);
    const avisoOrden = useRef(null);
    const [intentos, setIntentos] = useState(0);
    const formulario = useRef(null);
    const claveEnvio = useRef(nuevaClaveEnvio());

    useEffect(() => {
        if (intentos > 0) irAlPrimerError(formulario.current);
    }, [intentos]);

    useEffect(() => {
        if (errorOrden) avisoOrden.current?.scrollIntoView({ block: 'nearest' });
    }, [errorOrden]);

    const esDeMantenimiento = expenseDetails.some(d => esMantenimiento(d.expenseType));
    const conOrden = esDeMantenimiento && registro === REGISTRO.CON_ORDEN;

    const conceptosOrden = useMemo(() => expenseDetails.map(d => ({
        id: d.id,
        descripcion: d.itemDescription,
        cantidad: d.quantity,
        precio: d.price,
        categoria: maintenanceCategories.find(c => String(c.value) === String(d.category))?.label || null,
        esMantenimiento: esMantenimiento(d.expenseType),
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
        setOrden(ordenVacia(fechaISOLocal(new Date())));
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

    const handleAddFacturas = (e) => {
        const nuevas = Array.from(e.target.files || []);
        e.target.value = ''; // permite volver a elegir el mismo archivo después de quitarlo
        const pdfs = nuevas.filter(f => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'));
        if (pdfs.length < nuevas.length) Swal.fire('Archivo no válido', 'Solo se pueden adjuntar facturas en PDF.', 'warning');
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
        const anterior = fechaISOLocal(ticketDate);
        setTicketDate(fecha);
        setOrden(prev => (prev.fecha === anterior ? { ...prev, fecha: fechaISOLocal(fecha) || '' } : prev));
    };

    const guardarOrden = async (idGasto) => {
        setErrorOrden(null);
        try {
            const { id_orden: idOrden } = await crearOrdenDeGasto({ orden, conceptos: conceptosOrden, idGasto, usuarioId: id });
            await palomear();
            Swal.fire({ toast: true, position: 'bottom-end', icon: 'success', title: `Gasto #${idGasto} guardado con la orden #${idOrden}`, showConfirmButton: false, timer: 3000 });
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

        setSaving(true);
        
        const isMX = country && country.value === 'MX';
        const apiFormData = new FormData();
        
        files.facturasPdf.forEach(f => apiFormData.append('factura_pdf_file[]', f));
        if (files.ticketJpg) apiFormData.append('ticket_jpg_file', files.ticketJpg);

        const generalData = {
            fecha_gasto: fechaISOLocal(expenseDate),
            fecha_ticket: fechaISOLocal(ticketDate),
            pais: country?.value,
            moneda: isMX ? 'MXN' : 'USD',
            monto_total: totalAmount,
            cantidad_original: originalAmount,
            tipo_cambio: isMX ? exchangeRate : '',
            id_usuario: id
        };
        apiFormData.append('generalData', JSON.stringify(generalData));

        const vaEnOrden = conceptosOrden.map(c => conOrden && destinoDeConcepto(orden, c) !== FUERA_DE_ORDEN);
        const detailsData = expenseDetails.map((detail, i) => ({
            id_tipo_gasto: detail.expenseType,
            id_articulo: detail.itemId,
            descripcion_articulo: detail.itemDescription,
            cantidad_articulo: detail.quantity,
            precio_unitario: detail.price,
            id_categoria_mantenimiento: detail.category || null,
            id_subcategoria_mantenimiento: detail.subcategory || null,
            ...(vaEnOrden[i] ? { omitir_inventario: 1 } : {}),
        }));
        apiFormData.append('detailsData', JSON.stringify(detailsData));
        if (conOrden && vaEnOrden.every(Boolean)) apiFormData.append('omitir_inventario', '1');
        apiFormData.append('clave_envio', claveEnvio.current);
        apiFormData.append('op', 'Alta');

        try {
            const res = await fetch(`${apiHost}/save_expense.php`, { method: 'POST', body: apiFormData });
            const result = await res.json();
            
            if (result.status === 'success') guardarUltimo('pais_gasto', country?.value);
            if (result.status === 'success' && conOrden) {
                await guardarOrden(result.id_gasto);
            } else if (result.status === 'success') {
                await palomear();
                Swal.fire({ toast: true, position: 'bottom-end', icon: 'success', title: result.ya_existia ? 'El gasto ya estaba guardado; no se duplicó' : 'Gasto guardado', showConfirmButton: false, timer: 2000 });
                onSuccess(); // 🚨 Cierra el modal y refresca la tabla
            } else {
                throw new Error(result.message);
            }
        } catch (err) {
            Swal.fire('No se pudo completar la operación', mensajeDeError(err), 'error');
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
            PaperProps={{ sx: { borderRadius: '8px', overflow: 'hidden' } }}
        >
            <style>{DATEPICKER_CSS}</style>

            <DialogTitle sx={{ bgcolor: 'var(--surface)', borderBottom: '1px solid var(--line)', px: { xs: 2, md: 4 }, py: 2.5 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                    <Box>
                        <Typography variant="overline" sx={{ display: 'none' }}>
                            Gastos · Nuevo
                        </Typography>
                        <Typography variant="h5" fontWeight={650} color="var(--fg)" letterSpacing="-0.02em" sx={{ mt: 0.25 }}>
                            Nuevo gasto
                        </Typography>
                    </Box>
                    <IconButton aria-label="Cerrar" onClick={cerrar} sx={{ color: 'var(--fg-subtle)' }} disabled={saving}>
                        <CloseIcon />
                    </IconButton>
                </Stack>
            </DialogTitle>

            <DialogContent ref={formulario} sx={{ bgcolor: 'var(--surface-2)', p: { xs: 2, md: 4 } }}>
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
                                        <Select 
                                            aria-invalid={Boolean(errores.campos.pais)}
                                            options={PAISES} value={country} onChange={(pais) => { setCountry(pais); setPaisSugerido(false); }} 
                                            styles={customSelectStyles} placeholder="Seleccionar…" menuPosition="fixed"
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
                                        <DatePicker
                                            ariaInvalid={errores.campos.fechaTicket ? 'true' : undefined}
                                            selected={ticketDate} onChange={cambiarFechaTicket}
                                            dateFormat="dd/MM/yyyy" placeholderText="Seleccionar fecha"
                                            className="expense-datepicker"
                                            wrapperClassName="expense-datepicker-wrapper"
                                            popperClassName="expense-datepicker-popper"
                                        />
                                    </CampoValidado>
                                </Grid>
                                <Grid
                                    size={{
                                        xs: 12,
                                        md: 4
                                    }}>
                                    <CampoValidado etiqueta="Fecha contable" error={errores.campos.fechaContable}>
                                        <DatePicker
                                            ariaInvalid={errores.campos.fechaContable ? 'true' : undefined}
                                            selected={expenseDate} onChange={setExpenseDate}
                                            dateFormat="dd/MM/yyyy"
                                            className="expense-datepicker"
                                            wrapperClassName="expense-datepicker-wrapper"
                                            popperClassName="expense-datepicker-popper"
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
                                    <TextField fullWidth value={money(totalAmount)} size="small" InputProps={{ readOnly: true, sx: { ...INPUT_SX, bgcolor: 'var(--surface-2)' } }} />
                                </Grid>
                            </Grid>
                        </Paper>

                        <Paper sx={CARD_SX} elevation={0}>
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
                                            <Paper key={detail.id} elevation={0} sx={{ p: 2, bgcolor: 'var(--surface-2)', borderRadius: 2, border: '1px solid var(--line)' }}>
                                                <Grid container spacing={2} alignItems="flex-start">
                                                
                                                    <Grid
                                                        size={{
                                                            xs: 12,
                                                            md: mdSelectSize
                                                        }}>
                                                        <FieldLabel>Tipo</FieldLabel>
                                                        <Select 
                                                            options={expenseTypes} value={expenseTypes.find(t => String(t.value) === String(detail.expenseType)) || null}
                                                            onChange={opt => handleDetailChange(detail.id, 'expenseType', opt?.value)}
                                                            styles={customSelectStyles} isLoading={typesLoading} placeholder="Tipo…" menuPosition="fixed"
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
                                                                options={relevantCategories} value={relevantCategories.find(c => c.value === detail.category) || null}
                                                                onChange={opt => handleDetailChange(detail.id, 'category', opt?.value)}
                                                                styles={customSelectStyles} isLoading={catLoading} placeholder="Categoría…" menuPosition="fixed"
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
                                                                <Select 
                                                                    aria-invalid={Boolean(errores.renglones[detail.id]?.subcategoria)}
                                                                    options={relevantSubs} value={relevantSubs.find(s => s.value === detail.subcategory) || null}
                                                                    onChange={opt => handleDetailChange(detail.id, 'subcategory', opt?.value)}
                                                                    styles={customSelectStyles} isDisabled={!detail.category} isLoading={subLoading} placeholder="Subcategoría…" menuPosition="fixed"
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
                                                                    color: 'var(--red-700)', border: '1px solid var(--red-200)', borderRadius: '4px',
                                                                    '&:hover': { bgcolor: '#b91c1c', color: '#fff', borderColor: 'var(--red-700)' },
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
                                    <Box data-error={errores.campos.conceptos ? '' : undefined} sx={{ py: 6, textAlign: 'center', borderRadius: 2, border: `1px dashed var(${errores.campos.conceptos ? '--red-600' : '--line-strong'})`, bgcolor: 'var(--surface-2)' }}>
                                        <ReceiptLongOutlinedIcon sx={{ fontSize: 28, color: 'var(--fg-faint)' }} />
                                        <Typography variant="body2" color="var(--fg-subtle)" fontWeight={600} sx={{ mt: 1 }}>
                                            Este gasto no tiene conceptos.
                                        </Typography>
                                        <Typography variant="caption" color={errores.campos.conceptos ? 'var(--red-700)' : 'var(--fg-subtle)'}>Agrega al menos uno para guardar.</Typography>
                                    </Box>
                                )}
                            </Stack>
                        </Paper>

                        {esDeMantenimiento && (
                            <Paper sx={{ ...CARD_SX, mt: 3 }} elevation={0}>
                                <Typography variant="body2" fontWeight={600} color="var(--fg-2)" sx={{ mb: 1 }}>
                                    ¿Este gasto lleva orden de servicio?
                                </Typography>
                                <ToggleButtonGroup
                                    exclusive size="small" value={registro} disabled={saving}
                                    onChange={(_evento, valor) => { if (valor) setRegistro(valor); }}
                                >
                                    <ToggleButton value={REGISTRO.NORMAL}>Gasto normal</ToggleButton>
                                    <ToggleButton value={REGISTRO.CON_ORDEN}>Con orden de servicio</ToggleButton>
                                </ToggleButtonGroup>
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
                                    <Typography variant="body2" color="var(--fg-subtle)">País</Typography>
                                    <Typography variant="body2" color="var(--fg-2)" fontWeight={600}>{country?.label || '—'}</Typography>
                                </Stack>
                                <Stack direction="row" justifyContent="space-between">
                                    <Typography variant="body2" color="var(--fg-subtle)">Fecha de ticket</Typography>
                                    <Typography variant="body2" color="var(--fg-2)" fontWeight={600}>{fechaCorta(fechaISOLocal(ticketDate))}</Typography>
                                </Stack>
                            </Stack>

                            <Divider sx={{ my: 2, borderColor: 'var(--line)' }} />

                            <Typography variant="caption" sx={{ color: 'var(--fg-subtle)', fontWeight: 600, }}>
                                TOTAL (USD)
                            </Typography>
                            <Typography variant="h4" fontWeight={650} color="var(--fg)" letterSpacing="-0.02em">
                                {money(totalAmount)}
                            </Typography>

                            <Divider sx={{ my: 2, borderColor: 'var(--line)' }} />

                            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
                                <Typography variant="overline" sx={SECTION_LABEL_SX}>Conceptos</Typography>
                                <Chip
                                    size="small"
                                    label={expenseDetails.length}
                                    sx={{ height: 18, fontSize: '0.72rem', fontWeight: 600, bgcolor: 'var(--surface-4)', color: 'var(--fg-muted)' }}
                                />
                            </Stack>

                            {expenseDetails.length === 0 ? (
                                <Typography variant="body2" color="var(--fg-subtle)">Sin conceptos.</Typography>
                            ) : (
                                <Stack spacing={0.75}>
                                    {expenseDetails.map((d, i) => (
                                        <Stack key={d.id || i} direction="row" justifyContent="space-between" spacing={1}>
                                            <Typography variant="body2" color="var(--fg-2)" noWrap sx={{ maxWidth: 170 }}>
                                                {d.itemDescription || 'Concepto'}
                                            </Typography>
                                            <Typography variant="body2" color="var(--fg-subtle)">×{d.quantity || 0}</Typography>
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
                                        <Paper key={`${f.name}-${f.lastModified}-${i}`} elevation={0} sx={{ p: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', bgcolor: 'var(--surface-2)', border: '1px solid var(--line)', borderRadius: 2 }}>
                                            <Typography variant="caption" fontWeight={600} color="var(--fg-2)" noWrap sx={{ maxWidth: 180 }} title={f.name}>{f.name}</Typography>
                                            <IconButton aria-label="Eliminar" size="small" onClick={() => handleRemoveFactura(i)} sx={{ color: 'var(--red-700)' }}><DeleteOutlineIcon fontSize="small"/></IconButton>
                                        </Paper>
                                    ))}
                                    <Button variant="outlined" component="label" fullWidth startIcon={<AttachFileIcon/>} sx={GHOST_BTN_SX}>
                                        {files.facturasPdf.length ? 'Agregar otra factura (PDF)' : 'Adjuntar facturas (PDF)'}
                                        <input hidden type="file" accept="application/pdf" multiple onChange={handleAddFacturas} />
                                    </Button>
                                </Stack>

                                {files.ticketJpg ? (
                                    <Paper elevation={0} sx={{ p: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', bgcolor: 'var(--surface-2)', border: '1px solid var(--line)', borderRadius: 2 }}>
                                        <Typography variant="caption" fontWeight={600} color="var(--fg-2)" noWrap sx={{ maxWidth: 180 }}>{files.ticketJpg.name}</Typography>
                                        <IconButton aria-label="Eliminar" size="small" onClick={() => handleRemoveFile('ticketJpg')} sx={{ color: 'var(--red-700)' }}><DeleteOutlineIcon fontSize="small"/></IconButton>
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

            <DialogActions sx={{ px: { xs: 2, md: 4 }, py: 2.5, bgcolor: 'var(--surface)', borderTop: '1px solid var(--line)', gap: 1 }}>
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