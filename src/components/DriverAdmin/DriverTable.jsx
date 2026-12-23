import React, { useState } from 'react';
import { Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography, Tooltip, IconButton, TablePagination, Menu, MenuItem, Chip } from '@/components/ui/piezas';
import {
  EditOutlined as EditOutlinedIcon, DeleteOutline as DeleteOutlineIcon, CheckCircle as CheckCircleIcon,
  Warning as WarningIcon, Error as ErrorIcon, HelpOutline as HelpOutlineIcon, MoreVert as MoreVertIcon,
  History as HistoryIcon,
} from '../ui/iconos';
import CalificacionChip from '../Encuestas/CalificacionChip';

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

const RowActions = ({ driver, openDriverEditor, handleOpenBaja, onHistorial }) => {
    const [anchorEl, setAnchorEl] = useState(null);
    const open = Boolean(anchorEl);
    const handleClick = (event) => setAnchorEl(event.currentTarget);
    const handleClose = () => setAnchorEl(null);

    return (
        <>
            <IconButton aria-label="Más acciones" size="small" onClick={handleClick}>
                <MoreVertIcon />
            </IconButton>
            <Menu anchorEl={anchorEl} open={open} onClose={handleClose}>
                <MenuItem onClick={() => { handleClose(); openDriverEditor(driver); }}>
                    <EditOutlinedIcon sx={{ mr: 1, fontSize: 'small' }} /> Editar
                </MenuItem>
                {onHistorial && (
                    <MenuItem onClick={() => { handleClose(); onHistorial(driver); }}>
                        <HistoryIcon sx={{ mr: 1, fontSize: 'small' }} /> Historial
                    </MenuItem>
                )}
                {/* Mostramos el botón de Baja solo si el conductor está activo */}
                {(driver.estado || 'Activo') === 'Activo' && (
                    <MenuItem onClick={() => { handleClose(); handleOpenBaja(driver); }} sx={{ color: 'error.main' }}>
                        <DeleteOutlineIcon sx={{ mr: 1, fontSize: 'small' }} /> Dar de baja
                    </MenuItem>
                )}
            </Menu>
        </>
    );
};

const DriverTable = ({ filteredDrivers, visibleConfigFields, page, setPage, rowsPerPage, setRowsPerPage, openDriverEditor, handleOpenBaja, calificaciones = new Map(), onVerCalificacion, onHistorial, fallo = false }) => {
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
                            <TableCell sx={{ fontWeight: 600, color: 'var(--fg-muted)' }}>#</TableCell>
                            <TableCell sx={{ fontWeight: 600, color: 'var(--fg-muted)', minWidth: 150 }}>Nombre</TableCell>
                            <TableCell sx={{ fontWeight: 600, color: 'var(--fg-muted)' }}>Estado</TableCell>
                            <TableCell sx={{ fontWeight: 600, color: 'var(--fg-muted)', whiteSpace: 'nowrap' }}>Calificación</TableCell>
                            {visibleConfigFields.map(req => (
                                <TableCell key={req.key_name} align="center" sx={{ fontWeight: 600, color: 'var(--fg-muted)', whiteSpace: 'nowrap' }}>
                                    <Tooltip title={req.label}>
                                        <span>{req.label.length > 22 ? `${req.label.slice(0, 21)}…` : req.label}</span>
                                    </Tooltip>
                                </TableCell>
                            ))}
                            <TableCell align="center" sx={{ fontWeight: 600, color: 'var(--fg-muted)', minWidth: 80 }}>Acciones</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {filteredDrivers.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage).map(driver => (
                            <TableRow key={driver.driver_id} hover>
                                <TableCell>{driver.driver_id}</TableCell>
                                <TableCell sx={{ fontWeight: 600, color: 'var(--fg)' }}>{driver.nombre}</TableCell>
                                <TableCell>
                                    <Chip 
                                        label={(driver.estado || 'Activo')} 
                                        color={(driver.estado || 'Activo') === 'Activo' ? 'success' : 'error'}
                                        size="small" 
                                        variant="outlined" 
                                        sx={{ fontWeight: 600 }}
                                    />
                                </TableCell>
                                <TableCell>
                                    <CalificacionChip
                                        calificacion={calificaciones.get(Number(driver.driver_id))?.calificacion}
                                        evaluaciones={calificaciones.get(Number(driver.driver_id))?.evaluaciones}
                                        onClick={() => onVerCalificacion?.(driver)}
                                    />
                                </TableCell>
                                {visibleConfigFields.map(req => (
                                    <TableCell key={req.key_name} align="center" sx={{ maxWidth: 100 }}>
                                        {renderDocIcon(req, driver.docs?.[req.key_name])}
                                    </TableCell>
                                ))}
                                <TableCell align="center" sx={{ whiteSpace: 'nowrap' }}>
                                    <RowActions 
                                        driver={driver} 
                                        openDriverEditor={openDriverEditor} 
                                        handleOpenBaja={handleOpenBaja} 
                                        onHistorial={onHistorial}
                                    />
                                </TableCell>
                            </TableRow>
                        ))}
                        {filteredDrivers.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={visibleConfigFields.length + 5} align="center" sx={{ py: 3 }}>
                                    <Typography color="text.secondary">{fallo ? 'Sin datos por mostrar.' : 'No se encontraron conductores.'}</Typography>
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </TableContainer>
            <TablePagination
                component="div"
                count={filteredDrivers.length}
                page={page}
                onPageChange={handleChangePage}
                rowsPerPage={rowsPerPage}
                onRowsPerPageChange={handleChangeRowsPerPage}
                rowsPerPageOptions={[10, 25, 50]}
                labelRowsPerPage="Conductores por página:"
            />
        </Paper>
    );
};

export default DriverTable;