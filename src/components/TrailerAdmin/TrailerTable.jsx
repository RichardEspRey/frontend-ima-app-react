import React from 'react';
import { Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography, Tooltip, IconButton, TablePagination } from '@/components/ui/piezas';
import {
  EditOutlined as EditOutlinedIcon, DeleteOutline as DeleteOutlineIcon, CheckCircle as CheckCircleIcon,
  Warning as WarningIcon, Error as ErrorIcon, HelpOutline as HelpOutlineIcon,
} from '../ui/iconos';

const apiHost = import.meta.env.VITE_API_HOST;

const renderDocIcon = (req, val) => {
    if (req.tipo === 'text') {
        return val?.valor_texto ? <Typography variant="body2" fontWeight={600} color="primary" noWrap>{val.valor_texto}</Typography> : <Typography variant="body2" color="text.disabled">-</Typography>;
    }

    if (!val || (!val.url_pdf && !val.valor_texto)) {
        return <Tooltip title="Faltante"><HelpOutlineIcon sx={{ color: 'var(--fg-faint)' }} /></Tooltip>;
    }

    if (req.tiene_vencimiento == 1 && val.fecha_vencimiento) {
        const diff = Math.floor((new Date(val.fecha_vencimiento) - new Date()) / (1000 * 60 * 60 * 24));
        if (diff < 0) return <Tooltip title={`Vencido: ${val.fecha_vencimiento}`}><ErrorIcon color="error" /></Tooltip>;
        if (diff <= 30) return <Tooltip title={`Vence pronto: ${val.fecha_vencimiento}`}><WarningIcon color="warning" /></Tooltip>;
    }
    
    return (
        <Tooltip title={val.fecha_vencimiento ? `Vigente hasta ${val.fecha_vencimiento}` : 'Archivo adjunto'}>
            <a href={`${apiHost}/${val.url_pdf}`} target="_blank" rel="noreferrer" style={{color: 'inherit'}}>
                <CheckCircleIcon color="success" sx={{ '&:hover': { opacity: 0.7 } }} />
            </a>
        </Tooltip>
    );
};

const TrailerTable = ({ filteredCajas, visibleConfigFields, page, setPage, rowsPerPage, setRowsPerPage, openTrailerEditor, deleteTrailer, fallo = false }) => {
    const handleChangePage = (event, newPage) => setPage(newPage);
    const handleChangeRowsPerPage = (event) => {
        setRowsPerPage(parseInt(event.target.value, 10));
        setPage(0);
    };

    return (
        <Paper elevation={0} sx={{ border: '1px solid var(--line)', borderRadius: '8px', overflow: 'hidden' }}>
            <TableContainer fijarUltima sx={{ overflowX: 'auto' }}> 
                <Table size="small">
                    <TableHead sx={{ bgcolor: 'var(--surface-3)' }}>
                        <TableRow>
                            <TableCell sx={{ fontWeight: 600, color: 'var(--fg-muted)', minWidth: 80 }}>No. caja</TableCell>
                            <TableCell sx={{ fontWeight: 600, color: 'var(--fg-muted)', minWidth: 100 }}>Placa</TableCell>
                            <TableCell sx={{ fontWeight: 600, color: 'var(--fg-muted)', minWidth: 100 }}>Estado</TableCell>
                            {visibleConfigFields.map(req => (
                                <TableCell key={req.key_name} align="center" sx={{ fontWeight: 600, color: 'var(--fg-muted)', whiteSpace: 'nowrap' }}>
                                    <Tooltip title={req.label}>
                                        <span>{req.label.length > 22 ? `${req.label.slice(0, 21)}…` : req.label}</span>
                                    </Tooltip>
                                </TableCell>
                            ))}
                            <TableCell align="center" sx={{ fontWeight: 600, color: 'var(--fg-muted)', minWidth: 100 }}>Acciones</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {filteredCajas.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage).map(caja => (
                            <TableRow key={caja.caja_id} hover>
                                <TableCell sx={{ fontWeight: 650, color: 'var(--fg)' }}>{caja.no_caja}</TableCell>
                                <TableCell>{caja.no_placa || '-'}</TableCell>
                                <TableCell>{caja.estado_placa || '-'}</TableCell>
                                {visibleConfigFields.map(req => (
                                    <TableCell key={req.key_name} align="center" sx={{ maxWidth: 100 }}>
                                        {renderDocIcon(req, caja.docs?.[req.key_name])}
                                    </TableCell>
                                ))}
                                <TableCell align="center" sx={{ whiteSpace: 'nowrap' }}>
                                    <IconButton aria-label="Editar" size="small" color="primary" onClick={() => openTrailerEditor(caja)}><EditOutlinedIcon /></IconButton>
                                    <IconButton aria-label="Eliminar" size="small" color="error" onClick={() => deleteTrailer(caja.caja_id)}><DeleteOutlineIcon /></IconButton>
                                </TableCell>
                            </TableRow>
                        ))}
                        {filteredCajas.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={visibleConfigFields.length + 4} align="center" sx={{ py: 4 }}>
                                    <Typography color="text.secondary">{fallo ? 'Sin datos por mostrar.' : 'No se encontraron cajas registradas.'}</Typography>
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </TableContainer>
            <TablePagination
                component="div" count={filteredCajas.length} page={page} onPageChange={handleChangePage}
                rowsPerPage={rowsPerPage} onRowsPerPageChange={handleChangeRowsPerPage} rowsPerPageOptions={[10, 25, 50]}
                labelRowsPerPage="Cajas por página:" labelDisplayedRows={({ from, to, count }) => `${from}-${to} de ${count}`}
            />
        </Paper>
    );
};

export default TrailerTable;