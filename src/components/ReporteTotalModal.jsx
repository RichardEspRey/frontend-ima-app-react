import { useState } from 'react';
import {
    Dialog, DialogTitle, DialogContent, DialogActions, Button, Box,
    Table, TableBody, TableCell, TableRow, Typography, Stack, TextField,
    CircularProgress, Alert,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import KeyboardArrowRightIcon from '@mui/icons-material/KeyboardArrowRight';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import { mensajeDeError } from '../utils/errores';

const apiHost = import.meta.env.VITE_API_HOST;

// ── Estilos del estado de resultados ─────────────────────────────────────────
const COLOR_HEADER = '#b8cce4';
const COLOR_FILA_A = '#dbe5f1';
const COLOR_FILA_B = '#c5d6ea';

const money = (v) =>
    new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        .format(Number(v || 0));

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio',
    'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

// 'YYYY-MM-DD' → '1 de enero de 2026' (sin pasar por Date para evitar el desfase de zona horaria)
const fechaLarga = (iso) => {
    const [y, m, d] = (iso || '').split('-').map(Number);
    if (!y || !m || !d) return iso || '';
    return `${d} de ${MESES[m - 1]} de ${y}`;
};

// Estructura que regresa reporte_total.php
const REPORTE_VACIO = {
    ventas_totales: 0,
    gastos_operacion: [],        // [{ concepto, monto }]
    gastos_administracion: [],   // [{ id, concepto, monto, categorias: [{ id, concepto, monto, subcategorias: [...] }] }]
};

const sumar = (lista) => lista.reduce((sum, g) => sum + Number(g.monto || 0), 0);

// Fila del reporte: concepto | detalle | total
// sangria: nivel de indentación (true = 1). expandible/abierto: muestra la flecha y hace la fila clicable.
function Fila({ concepto, detalle, total, bold, sangria, zebra, expandible, abierto, onClick }) {
    const nivel = sangria === true ? 1 : Number(sangria || 0);
    const cellSx = {
        py: 0.4,
        px: 1,
        fontSize: '0.85rem',
        fontWeight: bold ? 700 : 400,
        borderBottom: '1px solid #fff',
        bgcolor: zebra ? COLOR_FILA_B : COLOR_FILA_A,
    };
    const Flecha = abierto ? KeyboardArrowDownIcon : KeyboardArrowRightIcon;
    return (
        <TableRow
            onClick={expandible ? onClick : undefined}
            sx={expandible ? { cursor: 'pointer', '&:hover td': { filter: 'brightness(0.96)' } } : undefined}
        >
            <TableCell sx={{ ...cellSx, pl: 1 + nivel * 2, borderRight: '1px solid #fff' }}>
                <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center' }}>
                    {expandible && <Flecha sx={{ fontSize: '1rem', mr: 0.5, ml: -2.5 }} />}
                    {concepto}
                </Box>
            </TableCell>
            <TableCell align="right" sx={{ ...cellSx, width: 150, borderRight: '1px solid #fff' }}>
                {detalle != null ? money(detalle) : ''}
            </TableCell>
            <TableCell align="right" sx={{ ...cellSx, width: 150 }}>
                {total != null ? money(total) : ''}
            </TableCell>
        </TableRow>
    );
}

// Fila vacía para separar secciones
const Separador = () => (
    <TableRow>
        <TableCell colSpan={3} sx={{ py: 0.5, bgcolor: COLOR_FILA_A, borderBottom: '1px solid #fff' }} />
    </TableRow>
);

export default function ReporteTotalModal({ open, onClose }) {
    const anioActual = new Date().getFullYear();
    const [desde, setDesde] = useState(`${anioActual}-01-01`);
    const [hasta, setHasta] = useState(`${anioActual}-12-31`);
    // Rango con el que se generó el reporte; null = se muestra el paso de fechas
    const [consultado, setConsultado] = useState(null);
    const [reporte, setReporte] = useState(REPORTE_VACIO);
    const [cargando, setCargando] = useState(false);
    const [error, setError] = useState('');
    // Llaves de las filas desplegadas en gastos de administración ('t-3', 'c-1', ...)
    const [abiertos, setAbiertos] = useState(() => new Set());

    const rangoInvalido = !desde || !hasta || desde > hasta;

    const consultar = async () => {
        if (rangoInvalido || cargando) return;
        setCargando(true);
        setError('');
        try {
            const fd = new FormData();
            fd.append('op', 'reporte_total');
            fd.append('desde', desde);
            fd.append('hasta', hasta);
            const res = await fetch(`${apiHost}/reporte_total.php`, { method: 'POST', body: fd });
            const json = await res.json().catch(() => null);
            if (!res.ok || json?.status !== 'success') {
                throw new Error(json?.message || `Error ${res.status} al generar el reporte`);
            }
            setReporte({ ...REPORTE_VACIO, ...json.data });
            setAbiertos(new Set());
            setConsultado({ desde, hasta });
        } catch (e) {
            console.error('Error al obtener el reporte total', e);
            setError(mensajeDeError(e, 'No se pudo generar el reporte.'));
        } finally {
            setCargando(false);
        }
    };

    const cerrar = () => {
        setConsultado(null);
        setError('');
        onClose();
    };

    const alternar = (llave) =>
        setAbiertos((prev) => {
            const sig = new Set(prev);
            if (sig.has(llave)) sig.delete(llave); else sig.add(llave);
            return sig;
        });

    const totalGastosOperacion      = sumar(reporte.gastos_operacion);
    const totalGastosAdministracion = sumar(reporte.gastos_administracion);
    const utilidadOperacion = Number(reporte.ventas_totales || 0) - totalGastosOperacion - totalGastosAdministracion;

    // Gastos de administración desplegables: tipo → categorías → subcategorías.
    // El subtotal va en la columna de total del último tipo.
    const renderAdministracion = () => {
        const tipos = reporte.gastos_administracion;
        if (tipos.length === 0) {
            return <Fila concepto="Sin conceptos" detalle={0} total={totalGastosAdministracion} sangria />;
        }
        let zebra = false;
        const filas = [];
        tipos.forEach((tipo, i) => {
            const llaveT = `t-${tipo.id}`;
            const cats = tipo.categorias || [];
            filas.push(
                <Fila
                    key={llaveT}
                    concepto={tipo.concepto}
                    detalle={tipo.monto}
                    total={i === tipos.length - 1 ? totalGastosAdministracion : null}
                    sangria={1}
                    zebra={(zebra = !zebra)}
                    expandible={cats.length > 0}
                    abierto={abiertos.has(llaveT)}
                    onClick={() => alternar(llaveT)}
                />
            );
            if (!abiertos.has(llaveT)) return;
            cats.forEach((cat) => {
                const llaveC = `c-${cat.id}`;
                const subs = cat.subcategorias || [];
                filas.push(
                    <Fila
                        key={llaveC}
                        concepto={cat.concepto}
                        detalle={cat.monto}
                        sangria={2}
                        zebra={(zebra = !zebra)}
                        expandible={subs.length > 0}
                        abierto={abiertos.has(llaveC)}
                        onClick={() => alternar(llaveC)}
                    />
                );
                if (!abiertos.has(llaveC)) return;
                subs.forEach((sub) => {
                    filas.push(
                        <Fila
                            key={`s-${sub.id}`}
                            concepto={sub.concepto}
                            detalle={sub.monto}
                            sangria={3}
                            zebra={(zebra = !zebra)}
                        />
                    );
                });
            });
        });
        return filas;
    };

    // Lista de gastos: el último concepto lleva el subtotal en la columna de total
    const renderGastos = (lista, subtotal) =>
        lista.length === 0 ? (
            <Fila concepto="Sin conceptos" detalle={0} total={subtotal} sangria />
        ) : (
            lista.map((g, i) => (
                <Fila
                    key={`${g.concepto}-${i}`}
                    concepto={g.concepto}
                    detalle={g.monto}
                    total={i === lista.length - 1 ? subtotal : null}
                    sangria
                    zebra={i % 2 === 1}
                />
            ))
        );

    // Paso 1: elegir el rango de fechas
    if (!consultado) {
        return (
            <Dialog open={open} onClose={cerrar} maxWidth="xs" fullWidth>
                <DialogTitle sx={{ fontWeight: 700 }}>Reporte total</DialogTitle>
                <DialogContent dividers>
                    <Stack spacing={2.5} sx={{ pt: 1 }}>
                        <TextField
                            label="Desde"
                            type="date"
                            size="small"
                            value={desde}
                            onChange={(e) => setDesde(e.target.value)}
                            slotProps={{ inputLabel: { shrink: true } }}
                        />
                        <TextField
                            label="Hasta"
                            type="date"
                            size="small"
                            value={hasta}
                            onChange={(e) => setHasta(e.target.value)}
                            slotProps={{ inputLabel: { shrink: true } }}
                            error={!!desde && !!hasta && desde > hasta}
                            helperText={desde && hasta && desde > hasta ? 'Debe ser igual o posterior a "Desde".' : ' '}
                        />
                        {error && <Alert severity="error">{error}</Alert>}
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={cerrar}>Cancelar</Button>
                    <Button
                        variant="contained"
                        startIcon={cargando ? <CircularProgress size={16} color="inherit" /> : <SearchIcon />}
                        onClick={consultar}
                        disabled={rangoInvalido || cargando}
                    >
                        {cargando ? 'Consultando…' : 'Consultar'}
                    </Button>
                </DialogActions>
            </Dialog>
        );
    }

    // Paso 2: el reporte
    return (
        <Dialog open={open} onClose={cerrar} maxWidth="md" fullWidth>
            <DialogTitle sx={{ fontWeight: 700 }}>Reporte total</DialogTitle>

            <DialogContent dividers>
                <Box sx={{ maxWidth: 640, mx: 'auto' }}>
                    {/* Encabezado */}
                    <Box sx={{ bgcolor: COLOR_HEADER, textAlign: 'center', py: 0.75 }}>
                        <Typography fontWeight={700} fontSize="0.95rem">IMA Express</Typography>
                        <Typography fontWeight={700} fontSize="0.9rem">
                            Estado de Resultados del {fechaLarga(consultado.desde)} al {fechaLarga(consultado.hasta)}
                        </Typography>
                    </Box>
                    <Box sx={{ bgcolor: COLOR_FILA_A, textAlign: 'center', py: 0.25, borderTop: '1px solid #fff' }}>
                        <Typography fontSize="0.85rem">Estado de Resultados Analítico</Typography>
                    </Box>

                    <Table size="small">
                        <TableBody>
                            <Separador />

                            {/* Ventas */}
                            <Fila concepto="Ventas Totales" total={reporte.ventas_totales} bold />

                            <Separador />

                            {/* Gastos de operación */}
                            <Fila concepto="Gastos de Operación" bold zebra />
                            {renderGastos(reporte.gastos_operacion, totalGastosOperacion)}

                            <Separador />

                            {/* Gastos de administración */}
                            <Fila concepto="Gastos de Administración" bold zebra />
                            {renderAdministracion()}

                            <Separador />

                            <Fila concepto="Utilidad de operación" total={utilidadOperacion} bold zebra />
                        </TableBody>
                    </Table>
                </Box>
            </DialogContent>

            <DialogActions sx={{ justifyContent: 'space-between' }}>
                <Button startIcon={<ArrowBackIcon />} onClick={() => setConsultado(null)}>Cambiar fechas</Button>
                <Button onClick={cerrar}>Cerrar</Button>
            </DialogActions>
        </Dialog>
    );
}
