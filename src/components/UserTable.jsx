import { useState, useMemo } from 'react';
import { 
    Table, TableBody, TableCell, TableContainer, TableHead, TableRow, 
    Paper, TextField, Box, IconButton, TablePagination, Typography
} from '@/components/ui/piezas';
import { Edit as EditIcon, Search as SearchIcon } from './ui/iconos';

const UserTable = ({ users, onEditUser }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);

    // Filtrado de Usuarios
    const filteredUsers = useMemo(() => {
        if (!searchTerm) return users;
        
        const lowerCaseSearch = searchTerm.toLowerCase();
        
        return users.filter(user => 
            user.name.toLowerCase().includes(lowerCaseSearch) ||
            user.email.toLowerCase().includes(lowerCaseSearch) ||
            user.type.toLowerCase().includes(lowerCaseSearch)
        );
    }, [users, searchTerm]);

    // Paginación
    const paginatedUsers = useMemo(() => {
        return filteredUsers.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);
    }, [filteredUsers, page, rowsPerPage]);


    const handleChangePage = (event, newPage) => {
        setPage(newPage);
    };

    const handleChangeRowsPerPage = (event) => {
        setRowsPerPage(parseInt(event.target.value, 10));
        setPage(0);
    };

    return (
        <Paper elevation={0} sx={{ p: 3, border: '1px solid var(--line)', borderRadius: '8px' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">Lista de usuarios ({filteredUsers.length} resultados)</Typography>
                
                {/* Campo de Búsqueda */}
                <TextField
                    label="Buscar por nombre, email o rol"
                    variant="outlined"
                    size="small"
                    value={searchTerm}
                    onChange={(e) => {
                        setSearchTerm(e.target.value);
                        setPage(0); // Reiniciar paginación al buscar
                    }}
                    InputProps={{
                        endAdornment: <SearchIcon color="action" />,
                    }}
                    sx={{ width: 300 }}
                />
            </Box>

            <TableContainer fijarUltima>
                <Table>
                    <TableHead>
                        <TableRow sx={{ backgroundColor: 'action.hover' }}>
                            <TableCell sx={{ fontWeight: 650 }}>ID</TableCell>
                            <TableCell sx={{ fontWeight: 650 }}>Nombre</TableCell>
                            <TableCell sx={{ fontWeight: 650 }}>Email</TableCell>
                            <TableCell sx={{ fontWeight: 650 }}>Rol</TableCell>
                            <TableCell sx={{ fontWeight: 650 }}>Acciones</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {paginatedUsers.map((user) => (
                            <TableRow key={user.id} hover>
                                <TableCell>{user.id}</TableCell>
                                <TableCell>{user.name}</TableCell>
                                <TableCell>{user.email}</TableCell>
                                <TableCell>{user.type}</TableCell>
                                <TableCell>
                                    <IconButton 
                                        color="primary" 
                                        onClick={() => onEditUser(user)}
                                        aria-label={`Editar permisos de ${user.name}`}
                                    >
                                        <EditIcon />
                                    </IconButton>
                                </TableCell>
                            </TableRow>
                        ))}
                        {paginatedUsers.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={5} align="center">
                                    No se encontraron usuarios.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </TableContainer>

            {/* Paginación */}
            <TablePagination
                component="div"
                count={filteredUsers.length}
                page={page}
                onPageChange={handleChangePage}
                rowsPerPage={rowsPerPage}
                onRowsPerPageChange={handleChangeRowsPerPage}
                rowsPerPageOptions={[5, 10, 25]}
                labelRowsPerPage="Filas por página:"
            />
        </Paper>
    );
};

export default UserTable;