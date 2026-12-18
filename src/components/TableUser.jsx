import { useState, useMemo } from 'react';
import {
    Table, TableBody, TableCell, TableHead, TableRow,
    Paper, TextField, Box, Button, TablePagination, Typography, Chip,
    Tabs, Tab, Avatar, InputAdornment, Stack, Tooltip,
} from '@mui/material';
import { Search as SearchIcon, ManageAccounts as ManageAccountsIcon } from '@mui/icons-material';
import { HEADER_CELL_SX, PAGINATION_SX, CELL_STRONG_SX, CELL_MUTED_SX, CHIP_SX, GHOST_BTN_SX, INPUT_SX } from '../styles/estilosTabla';
import { isDriver } from '../utils/usuarios';
import { gestionaAccesos, nombreDeRol } from '../utils/perfil';
import { estaActivo, fechaDeBaja } from '../utils/bajaUsuarios';

const rolDe = (u) => nombreDeRol(u.type, { gestionaAccesos: gestionaAccesos(u.gestiona_accesos) });

const PESTANAS = [
    { id: 'administradores', etiqueta: 'Personal', incluye: (u) => estaActivo(u) && !isDriver(u.type) },
    { id: 'drivers', etiqueta: 'Operadores', incluye: (u) => estaActivo(u) && isDriver(u.type) },
    { id: 'bajas', etiqueta: 'Dados de baja', incluye: (u) => !estaActivo(u) },
];

const TABS_SX = {
    minHeight: 48,
    '& .MuiTabs-indicator': { height: 2, bgcolor: '#0f172a', borderRadius: 1 },
    '& .MuiTab-root': {
        minHeight: 48, minWidth: 0, px: 0, mr: 3, textTransform: 'none',
        fontWeight: 600, fontSize: '0.875rem', color: '#64748b', bgcolor: 'transparent',
        borderRadius: 0, transition: 'color 0.15s',
    },
    '& .MuiTab-root:hover, & .MuiTab-root.Mui-focusVisible': { bgcolor: 'transparent', color: '#0f172a' },
    '& .MuiTab-root.Mui-selected': { color: '#0f172a' },
};

const CONTEO_SX = (activa) => ({
    ml: 1, px: 0.9, py: 0.1, borderRadius: 10, fontSize: '0.72rem', fontWeight: 700, lineHeight: 1.6,
    bgcolor: activa ? '#0f172a' : '#f1f5f9', color: activa ? '#fff' : '#64748b',
    fontVariantNumeric: 'tabular-nums',
});

const PUNTO_SX = { width: 8, height: 8, borderRadius: '50%', bgcolor: '#22c55e', flexShrink: 0 };

const iniciales = (nombre) => (nombre || 'U').split(' ').filter(Boolean).map(p => p[0]).join('').substring(0, 2).toUpperCase();

const colorAvatar = (user) => {
    if (!estaActivo(user)) return { bgcolor: '#f1f5f9', color: '#94a3b8' };
    return isDriver(user.type) ? { bgcolor: '#f5f3ff', color: '#6d28d9' } : { bgcolor: '#eef2ff', color: '#4338ca' };
};

const Persona = ({ user }) => (
    <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
        <Avatar sx={{ width: 34, height: 34, fontSize: '0.8rem', fontWeight: 700, ...colorAvatar(user) }}>
            {iniciales(user.name)}
        </Avatar>
        <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" sx={{ ...CELL_STRONG_SX, color: estaActivo(user) ? CELL_STRONG_SX.color : '#64748b' }} noWrap>{user.name}</Typography>
            <Typography variant="caption" sx={CELL_MUTED_SX} noWrap>{user.user}</Typography>
        </Box>
    </Stack>
);

const TableUser = ({ users, onEditUser, soloDrivers = false }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [pestana, setPestana] = useState(soloDrivers ? 'drivers' : 'administradores');
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);

    const visiblesParaMi = useMemo(
        () => (soloDrivers ? users.filter(u => isDriver(u.type)) : users),
        [users, soloDrivers],
    );

    const pestanasVisibles = soloDrivers ? PESTANAS.filter(p => p.id !== 'administradores') : PESTANAS;
    const pestanaActiva = pestanasVisibles.find(p => p.id === pestana) ?? pestanasVisibles[0];
    const verBajas = pestanaActiva.id === 'bajas';

    const conteo = useMemo(
        () => Object.fromEntries(PESTANAS.map(p => [p.id, visiblesParaMi.filter(p.incluye).length])),
        [visiblesParaMi],
    );

    const filteredUsers = useMemo(() => {
        const deLaPestana = visiblesParaMi.filter(pestanaActiva.incluye);
        const lower = searchTerm.trim().toLowerCase();
        if (!lower) return deLaPestana;
        return deLaPestana.filter(user =>
            user.name?.toLowerCase().includes(lower) ||
            user.user?.toLowerCase().includes(lower) ||
            rolDe(user).toLowerCase().includes(lower) ||
            user.baja_motivo?.toLowerCase().includes(lower)
        );
    }, [visiblesParaMi, pestanaActiva, searchTerm]);

    const paginatedUsers = useMemo(
        () => filteredUsers.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
        [filteredUsers, page, rowsPerPage],
    );

    return (
        <Paper elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: 3, overflow: 'hidden' }}>
            <Stack
                direction={{ xs: 'column', md: 'row' }}
                justifyContent="space-between"
                alignItems={{ xs: 'stretch', md: 'center' }}
                gap={{ xs: 1, md: 2 }}
                sx={{ px: 2.5, pt: { xs: 1, md: 0 }, borderBottom: '1px solid #e2e8f0' }}
            >
                <Tabs
                    value={pestanaActiva.id}
                    onChange={(_e, valor) => { setPestana(valor); setPage(0); }}
                    variant="scrollable"
                    scrollButtons={false}
                    sx={TABS_SX}
                >
                    {pestanasVisibles.map(p => (
                        <Tab
                            disableRipple
                            key={p.id}
                            value={p.id}
                            label={(
                                <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center' }}>
                                    {p.etiqueta}
                                    <Box component="span" sx={CONTEO_SX(p.id === pestanaActiva.id)}>{conteo[p.id]}</Box>
                                </Box>
                            )}
                        />
                    ))}
                </Tabs>

                <TextField
                    placeholder={verBajas ? 'Buscar por nombre o motivo' : 'Buscar por nombre o usuario'}
                    size="small"
                    value={searchTerm}
                    onChange={(e) => { setSearchTerm(e.target.value); setPage(0); }}
                    InputProps={{
                        startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" sx={{ color: '#94a3b8' }} /></InputAdornment>,
                    }}
                    sx={{ width: { xs: '100%', md: 300 }, mb: { xs: 1.5, md: 0 }, '& .MuiOutlinedInput-root': { ...INPUT_SX, bgcolor: '#f8fafc' } }}
                />
            </Stack>

            <Box sx={{ overflowX: 'auto' }}>
                <Table>
                    <TableHead>
                        <TableRow sx={{ bgcolor: '#fafbfc' }}>
                            <TableCell sx={HEADER_CELL_SX}>Usuario</TableCell>
                            <TableCell sx={HEADER_CELL_SX}>Rol</TableCell>
                            {verBajas ? (
                                <>
                                    <TableCell sx={HEADER_CELL_SX}>Dado de baja</TableCell>
                                    <TableCell sx={HEADER_CELL_SX}>Motivo</TableCell>
                                </>
                            ) : (
                                <TableCell sx={HEADER_CELL_SX}>Estado</TableCell>
                            )}
                            <TableCell sx={HEADER_CELL_SX} align="right" />
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {paginatedUsers.map((user) => (
                            <TableRow key={user.id} hover sx={{ '&:last-child td': { borderBottom: 'none' } }}>
                                <TableCell><Persona user={user} /></TableCell>
                                <TableCell>
                                    <Chip label={rolDe(user)} size="small" variant="outlined" sx={CHIP_SX} />
                                </TableCell>
                                {verBajas ? (
                                    <>
                                        <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                            <Typography variant="body2" sx={{ color: '#334155', fontWeight: 600 }}>
                                                {fechaDeBaja(user.baja_fecha) || 'Sin fecha'}
                                            </Typography>
                                            {user.baja_por_nombre && (
                                                <Typography variant="caption" sx={CELL_MUTED_SX}>por {user.baja_por_nombre}</Typography>
                                            )}
                                        </TableCell>
                                        <TableCell sx={{ maxWidth: 320 }}>
                                            <Tooltip title={user.baja_motivo || ''} arrow placement="top-start">
                                                <Typography variant="body2" sx={{ color: user.baja_motivo ? '#334155' : '#94a3b8' }} noWrap>
                                                    {user.baja_motivo || 'Sin motivo'}
                                                </Typography>
                                            </Tooltip>
                                        </TableCell>
                                    </>
                                ) : (
                                    <TableCell>
                                        <Stack direction="row" spacing={1} alignItems="center">
                                            <Box sx={PUNTO_SX} />
                                            <Typography variant="body2" sx={{ color: '#334155' }}>Activo</Typography>
                                        </Stack>
                                    </TableCell>
                                )}
                                <TableCell align="right">
                                    <Button
                                        variant="outlined"
                                        size="small"
                                        startIcon={<ManageAccountsIcon fontSize="small" />}
                                        onClick={() => onEditUser(user)}
                                        aria-label={`Gestionar accesos de ${user.name}`}
                                        sx={{ ...GHOST_BTN_SX, py: 0.5, px: 1.5 }}
                                    >
                                        Gestionar
                                    </Button>
                                </TableCell>
                            </TableRow>
                        ))}
                        {paginatedUsers.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={verBajas ? 5 : 4} align="center" sx={{ py: 8, borderBottom: 'none' }}>
                                    <Typography variant="body2" fontWeight={600} color="#334155">
                                        {searchTerm ? 'Nadie coincide con la búsqueda' : verBajas ? 'Nadie está dado de baja' : 'No hay usuarios aquí'}
                                    </Typography>
                                    {verBajas && !searchTerm && (
                                        <Typography variant="caption" color="#94a3b8">
                                            Cuando alguien deje de trabajar en IMA, dalo de baja desde «Gestionar».
                                        </Typography>
                                    )}
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </Box>

            <Box sx={{ borderTop: '1px solid #e2e8f0' }}>
                <TablePagination
                    component="div"
                    count={filteredUsers.length}
                    page={page}
                    onPageChange={(_e, nueva) => setPage(nueva)}
                    rowsPerPage={rowsPerPage}
                    onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
                    rowsPerPageOptions={[5, 10, 25]}
                    labelRowsPerPage="Filas por página:"
                    labelDisplayedRows={({ from, to, count }) => `${from}–${to} de ${count}`}
                    sx={PAGINATION_SX}
                />
            </Box>
        </Paper>
    );
};

export default TableUser;
