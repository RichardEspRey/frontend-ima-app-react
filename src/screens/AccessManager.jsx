import { useState, useEffect, useCallback } from 'react';
import Flashy from '@pablotheblink/flashyjs';
import { useAuthStore } from '../store/useAuthStore';
import { GESTOR_ACCESOS_DRIVERS, menuItemsConfig } from '../config/menuConfig';
import TableUser from '../components/TableUser';
import { isDriver, permisosMovilesPara } from '../utils/usuarios';
import AccessDrawer from '../components/AccessDrawer';
import useFetchActiveDrivers from '../hooks/useFetchActiveDrivers';
import { darDeBaja, reactivarUsuario } from '../services/usuarios';
import {
    Typography, Box, CircularProgress,
    Alert, Snackbar, Button, Dialog, DialogTitle,
    DialogContent, DialogActions, TextField,
    FormControl, InputLabel, Select, MenuItem, Stack,
    List, ListItem, ListItemText, Checkbox, Divider, IconButton,
    Autocomplete,
} from '@mui/material';
import { PersonAdd as PersonAddIcon, Group as GroupIcon, Delete as DeleteIcon, Edit as EditIcon, Search as SearchIcon } from '@mui/icons-material';
import { InputAdornment, Chip } from '@mui/material';
import {
    PAGE_SHELL_SX, PAGE_OVERLINE_SX, PAGE_TITLE_SX, DARK_BTN_SX, GHOST_BTN_SX,
} from '../styles/estilosTabla';
import { avisarFallo } from '../utils/avisarFallo';
import { mensajeDeError } from '../utils/errores';

const ADMIN_TYPES = new Set(["admin"]);

const ProfileAccessManager = () => {
    const { user, fetchPermissions, userPermissions } = useAuthStore();
    const userType = String(user?.tipo_usuario || '').trim().toLowerCase();
    const isAdmin = ADMIN_TYPES.has(userType);
    const soloDrivers = !isAdmin && userPermissions?.[GESTOR_ACCESOS_DRIVERS.featureKey] === true;
    const apiHost = import.meta.env.VITE_API_HOST;
    const { activeDrivers } = useFetchActiveDrivers();

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [users, setUsers] = useState([]);
    const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);
    const [featuresDesktop, setFeaturesDesktop] = useState([]);
    const [featuresMobile, setFeaturesMobile] = useState([]);
    const [featuresLoading, setFeaturesLoading] = useState(false);

    const [teamsModalOpen, setTeamsModalOpen] = useState(false);
    const [teamsList, setTeamsList] = useState([]);
    const [allUsersList, setAllUsersList] = useState([]);
    const [selectedTeamId, setSelectedTeamId] = useState('');
    const [teamMembers, setTeamMembers] = useState([]); 
    const [newTeamForm, setNewTeamForm] = useState({ name: '', description: '' });
    const [teamToDelete, setTeamToDelete] = useState(null);
    const [editingTeamId, setEditingTeamId] = useState(null);
    const [userSearchTerm, setUserSearchTerm] = useState('');

    const tipoInicial = soloDrivers ? 'Driver' : '';
    const [newUserModal, setNewUserModal] = useState({ open: false, name: '', user: '', pass: '', type: tipoInicial, driver_id: '' });
    const sectionsToManage = isAdmin ? [...menuItemsConfig, GESTOR_ACCESOS_DRIVERS] : menuItemsConfig;

    const fetchUsers = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const formData = new FormData();
            formData.append('op', 'get_users');
            const response = await fetch(`${apiHost}/features.php`, { method: 'POST', body: formData });
            const data = await response.json();
            if (data.status === 'success') setUsers(data.users);
            else setError(data.message || 'Error al cargar usuarios.');
        } catch { setError('No se pudo conectar con el servidor.'); }
        setLoading(false);
    }, [apiHost]);

    useEffect(() => { fetchUsers(); }, [fetchUsers]);

    const handleOpenDrawer = async (userToEdit) => {
        if (soloDrivers && !isDriver(userToEdit.type)) return;
        setSelectedUser(userToEdit);
        setIsDrawerOpen(true);
        setFeaturesDesktop([]);
        setFeaturesMobile([]);
        setFeaturesLoading(true);

        try {
            const formData = new FormData();
            formData.append('op', 'get_all_user_features');
            formData.append('user_id', userToEdit.id);
            const res = await fetch(`${apiHost}/features.php`, { method: 'POST', body: formData });
            const data = await res.json();
            const allFeatures = data.status === 'success' ? data.features : [];

            setFeaturesDesktop(allFeatures.filter(f => f.plataform === 'Desktop'));
            setFeaturesMobile(allFeatures.filter(f => f.plataform === 'Mobile'));
        } catch (err) { avisarFallo('No se pudieron cargar los permisos', err); }
        setFeaturesLoading(false);
    };

    const handleCloseDrawer = () => {
        setIsDrawerOpen(false);
        setSelectedUser(null);
        setFeaturesDesktop([]);
        setFeaturesMobile([]);
    };

    const handleToggleFeature = async (userId, featureId, plataform, enabled) => {
        const permiso = featuresMobile.find(f => f.feature_id === featureId);
        if (plataform !== 'Desktop' && enabled && permiso && permisosMovilesPara([permiso], selectedUser?.type).length === 0) {
            return Flashy.error(isDriver(selectedUser?.type)
                ? 'A los Drivers solo se les da Mis viajes y Mis pagos.'
                : 'Mis viajes y Mis pagos son solo para Drivers.');
        }
        const updater = (features) => features.map(f => f.feature_id === featureId ? { ...f, enabled: enabled ? 1 : 0 } : f);
        if (plataform === 'Desktop') setFeaturesDesktop(prev => updater(prev));
        else setFeaturesMobile(prev => updater(prev));

        try {
            const formData = new FormData();
            formData.append('op', 'toggle_user_feature');
            formData.append('user_id', userId);
            formData.append('feature_id', featureId);
            formData.append('enabled', enabled ? '1' : '0'); // 🚨 Estricto

            const res = await fetch(`${apiHost}/features.php`, { method: 'POST', body: formData });
            const data = await res.json();

            if (data.status === 'success') {
                Flashy.success(enabled ? 'Permiso otorgado.' : 'Permiso revocado.');
                if (String(userId) === String(user?.id)) await fetchPermissions(userId);
            } else {
                const reverter = (features) => features.map(f => f.feature_id === featureId ? { ...f, enabled: enabled ? 0 : 1 } : f);
                if (plataform === 'Desktop') setFeaturesDesktop(prev => reverter(prev));
                else setFeaturesMobile(prev => reverter(prev));
                setSnackbar({ open: true, message: data.message || 'Error al actualizar.', severity: 'error' });
            }
        } catch {
            setSnackbar({ open: true, message: 'Error de conexión.', severity: 'error' });
        }
    };

    const handleOpenNewUser = () => setNewUserModal({ open: true, name: '', user: '', pass: '', type: tipoInicial, driver_id: '' });
    const handleCloseNewUser = () => setNewUserModal({ open: false, name: '', user: '', pass: '', type: tipoInicial, driver_id: '' });
    const handleNewUserChange = (field) => (e) => setNewUserModal(prev => ({ ...prev, [field]: e.target.value }));

    const handleCreateUser = async () => {
        const { name, user: username, pass, type, driver_id } = newUserModal;
        if (!name || !username || !pass || !type) return Flashy.error('Todos los campos son requeridos para crear el usuario.');
        if (soloDrivers && type !== 'Driver') return Flashy.error('Solo puedes crear accesos de Drivers.');
        if (type === 'Driver' && !driver_id) return Flashy.error('Selecciona el Conductor al que pertenece este acceso.');
        try {
            const formData = new FormData();
            formData.append('op', 'create_user'); formData.append('name', name);
            formData.append('user', username); formData.append('pass', pass); formData.append('type', type);
            formData.append('driver_id', type === 'Driver' ? driver_id : '');
            const res = await fetch(`${apiHost}/features.php`, { method: 'POST', body: formData });
            const data = await res.json();
            if (data.status === 'success') {
                setSnackbar({ open: true, message: 'Usuario creado exitosamente.', severity: 'success' });
                handleCloseNewUser(); fetchUsers();
            } else setSnackbar({ open: true, message: data.message || 'Error al crear.', severity: 'error' });
        } catch { setSnackbar({ open: true, message: 'Error de conexión.', severity: 'error' }); }
    };

    const handleUpdateUser = async (userId, data) => {
        if (soloDrivers && data.type !== 'Driver') return Flashy.error('Solo puedes administrar accesos de Drivers.');
        if (data.type === 'Driver' && !data.driver_id) return Flashy.error('Selecciona el Conductor al que pertenece este acceso.');
        try {
            const formData = new FormData();
            formData.append('op', 'update_user'); formData.append('user_id', userId);
            formData.append('name', data.name); formData.append('user', data.user);
            formData.append('type', data.type); formData.append('active', data.active);
            formData.append('driver_id', data.type === 'Driver' ? data.driver_id : '');
            if (data.pass) formData.append('pass', data.pass);
            if (data.type !== 'Driver') {
                formData.append('correo', String(data.correo || '').trim());
                formData.append('fecha_ingreso', data.fecha_ingreso || '');
            }
            const res = await fetch(`${apiHost}/features.php`, { method: 'POST', body: formData });
            const response = await res.json();
            if (response.status === 'success') {
                Flashy.success('Usuario actualizado.');
                fetchUsers(); handleCloseDrawer();
            } else setSnackbar({ open: true, message: response.message || 'Error al actualizar.', severity: 'error' });
        } catch { setSnackbar({ open: true, message: 'Error de conexión.', severity: 'error' }); }
    };

    const refrescarUsuario = async (userId) => {
        const fd = new FormData();
        fd.append('op', 'get_users');
        const res = await fetch(`${apiHost}/features.php`, { method: 'POST', body: fd });
        const data = await res.json();
        if (data.status !== 'success') return;
        setUsers(data.users);
        const actualizado = data.users.find(u => String(u.id) === String(userId));
        if (actualizado) setSelectedUser(actualizado);
    };

    const handleDarDeBaja = async (userId, motivo) => {
        try {
            await darDeBaja(userId, motivo);
            Flashy.success('Usuario dado de baja.');
            await refrescarUsuario(userId);
            return true;
        } catch (err) {
            setSnackbar({ open: true, message: mensajeDeError(err, 'No se pudo dar de baja.'), severity: 'error' });
            return false;
        }
    };

    const handleReactivar = async (userId) => {
        try {
            await reactivarUsuario(userId);
            Flashy.success('Cuenta reactivada.');
            await refrescarUsuario(userId);
            return true;
        } catch (err) {
            setSnackbar({ open: true, message: mensajeDeError(err, 'No se pudo reactivar.'), severity: 'error' });
            return false;
        }
    };

    const handleOpenTeamsManager = async () => {
        setTeamsModalOpen(true);
        loadTeamsAndUsers();
    };

    const loadTeamsAndUsers = async () => {
        try {
            const fd1 = new FormData(); fd1.append('op', 'get_teams');
            const res1 = await fetch(`${apiHost}/teams.php`, { method: 'POST', body: fd1 });
            const data1 = await res1.json();
            if(data1.status === 'success') setTeamsList(data1.data);

            const fd2 = new FormData(); fd2.append('op', 'get_users');
            const res2 = await fetch(`${apiHost}/teams.php`, { method: 'POST', body: fd2 });
            const data2 = await res2.json();
            if(data2.status === 'success') setAllUsersList(data2.data);
        } catch (e) { avisarFallo('No se pudieron cargar los equipos', e); }
    };

    const handleCreateTeam = async () => {
        if(!newTeamForm.name) return Flashy.error("El nombre del equipo es obligatorio");
        try {
            const fd = new FormData();
            fd.append('op', 'create_team');
            fd.append('name', newTeamForm.name);
            fd.append('description', newTeamForm.description);
            const res = await fetch(`${apiHost}/teams.php`, { method: 'POST', body: fd });
            const data = await res.json();
            if (data.status !== 'success') throw new Error(data.message || 'No se pudo crear el equipo.');
            Flashy.success(data.message);
            setNewTeamForm({ name: '', description: '' });
            loadTeamsAndUsers();
        } catch (e) {
            setSnackbar({ open: true, message: mensajeDeError(e, 'No se pudo crear el equipo.'), severity: 'error' });
        }
    };

    const handleSelectTeam = async (teamId) => {
        setSelectedTeamId(teamId);
        try {
            const fd = new FormData();
            fd.append('op', 'get_team_users');
            fd.append('team_id', teamId);
            const res = await fetch(`${apiHost}/teams.php`, { method: 'POST', body: fd });
            const data = await res.json();
            if(data.status === 'success') setTeamMembers(data.data); // Array de IDs
        } catch (e) { avisarFallo('No se pudieron cargar los integrantes del equipo', e); }
    };

    const handleToggleMember = (userId) => {
        setTeamMembers(prev => 
            prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
        );
    };

    const handleSaveTeamMembers = async () => {
        try {
            const fd = new FormData();
            fd.append('op', 'save_team_users');
            fd.append('team_id', selectedTeamId);
            fd.append('users', JSON.stringify(teamMembers));
            const res = await fetch(`${apiHost}/teams.php`, { method: 'POST', body: fd });
            const data = await res.json();
            if (data.status !== 'success') throw new Error(data.message || 'No se guardaron los integrantes.');
            setSnackbar({ open: true, message: 'Integrantes guardados', severity: 'success' });
        } catch (e) {
            setSnackbar({ open: true, message: mensajeDeError(e, 'No se guardaron los integrantes.'), severity: 'error' });
        }
    };

    const confirmDeleteTeam = async () => {
        if (!teamToDelete) return;
        try {
            const fd = new FormData();
            fd.append('op', 'delete_team');
            fd.append('team_id', teamToDelete);
            const res = await fetch(`${apiHost}/teams.php`, { method: 'POST', body: fd });
            const data = await res.json();
            if (data.status !== 'success') throw new Error(data.message || 'No se pudo eliminar el equipo.');
            setSnackbar({ open: true, message: 'Equipo eliminado', severity: 'success' });
            
            if (selectedTeamId === teamToDelete) {
                setSelectedTeamId('');
                setTeamMembers([]);
            }
            setTeamToDelete(null);
            loadTeamsAndUsers();
        } catch (e) {
            setSnackbar({ open: true, message: mensajeDeError(e, 'No se pudo eliminar el equipo.'), severity: 'error' });
        }
    };

    const handleEditClick = (team) => {
        setEditingTeamId(team.team_id);
        setNewTeamForm({ name: team.name, description: team.description });
    };

    const handleCancelEdit = () => {
        setEditingTeamId(null);
        setNewTeamForm({ name: '', description: '' });
    };

    const handleUpdateTeam = async () => {
        if(!newTeamForm.name) return Flashy.error("El nombre del equipo es obligatorio");
        try {
            const fd = new FormData();
            fd.append('op', 'edit_team');
            fd.append('team_id', editingTeamId);
            fd.append('name', newTeamForm.name);
            fd.append('description', newTeamForm.description);
            const res = await fetch(`${apiHost}/teams.php`, { method: 'POST', body: fd });
            const data = await res.json();
            if (data.status !== 'success') throw new Error(data.message || 'No se pudo actualizar el equipo.');
            Flashy.success('Equipo actualizado');
            handleCancelEdit();
            loadTeamsAndUsers();
        } catch (e) {
            setSnackbar({ open: true, message: mensajeDeError(e, 'No se pudo actualizar el equipo.'), severity: 'error' });
        }
    };

    const handleCloseSnackbar = () => setSnackbar(prev => ({ ...prev, open: false }));

    if (!user || (!isAdmin && !soloDrivers)) {
        return (
            <Box sx={PAGE_SHELL_SX}>
                <Alert severity="error">Acceso denegado. No tienes permiso para ver esta sección.</Alert>
            </Box>
        );
    }

    if (loading) return <Box display="flex" justifyContent="center" alignItems="center" height="80vh"><CircularProgress /></Box>;

    return (
        <Box sx={PAGE_SHELL_SX}>
            <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', md: 'flex-end' }} gap={2} sx={{ mb: 4 }}>
                <Box>
                    <Typography variant="overline" sx={PAGE_OVERLINE_SX}>Administración</Typography>
                    <Typography variant="h4" fontWeight={800} color="#0f172a" sx={PAGE_TITLE_SX}>
                        Gestor de accesos
                    </Typography>
                    <Typography variant="body2" color="#64748b" sx={{ mt: 0.5 }}>
                        {soloDrivers
                            ? 'Da de alta a los Drivers y decide qué pueden usar en la app móvil.'
                            : 'Usuarios, sus permisos en escritorio y en el móvil, y los equipos de trabajo.'}
                    </Typography>
                </Box>

                <Stack direction="row" spacing={1.5}>
                    {isAdmin && (
                        <Button variant="outlined" startIcon={<GroupIcon />} onClick={handleOpenTeamsManager} sx={GHOST_BTN_SX}>
                            Gestor de equipos
                        </Button>
                    )}
                    <Button variant="contained" startIcon={<PersonAddIcon />} onClick={handleOpenNewUser} sx={DARK_BTN_SX}>
                        {soloDrivers ? 'Nuevo Driver' : 'Nuevo usuario'}
                    </Button>
                </Stack>
            </Stack>

            {soloDrivers && (
                <Alert severity="info" sx={{ mb: 3, borderRadius: 2 }}>
                    Tienes acceso al gestor solo para los Drivers: puedes darlos de alta, editar sus datos y sus permisos del móvil.
                </Alert>
            )}

            {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
            <TableUser users={users} onEditUser={handleOpenDrawer} soloDrivers={soloDrivers} />

            <AccessDrawer
                open={isDrawerOpen}
                handleClose={handleCloseDrawer}
                user={selectedUser}
                featuresDesktop={featuresDesktop}
                featuresMobile={featuresMobile}
                featuresLoading={featuresLoading}
                onToggleFeature={handleToggleFeature}
                onUpdateUser={handleUpdateUser}
                sectionsToManage={sectionsToManage}
                soloDrivers={soloDrivers}
                actor={user}
                usuarios={users}
                onDarDeBaja={handleDarDeBaja}
                onReactivar={handleReactivar}
            />

            <Dialog open={newUserModal.open} onClose={handleCloseNewUser} maxWidth="sm" fullWidth>
                <DialogTitle>Nuevo Usuario</DialogTitle>
                <DialogContent>
                    <Stack spacing={2} sx={{ mt: 1 }}>
                        <TextField label="Nombre" value={newUserModal.name} onChange={handleNewUserChange('name')} fullWidth size="small" autoFocus />
                        <TextField label="Usuario" value={newUserModal.user} onChange={handleNewUserChange('user')} fullWidth size="small" />
                        <TextField label="Contraseña" type="password" value={newUserModal.pass} onChange={handleNewUserChange('pass')} fullWidth size="small" />
                        <FormControl fullWidth size="small">
                            <InputLabel>Tipo</InputLabel>
                            <Select value={newUserModal.type} label="Tipo" onChange={handleNewUserChange('type')} disabled={soloDrivers}>
                                {!soloDrivers && <MenuItem value="Administrativo">Usuario</MenuItem>}
                                <MenuItem value="Driver">Operador</MenuItem>
                            </Select>
                        </FormControl>
                        {newUserModal.type === 'Driver' && (
                            <Autocomplete
                                size="small"
                                options={activeDrivers}
                                getOptionLabel={(d) => d.nombre || ''}
                                isOptionEqualToValue={(a, b) => a.driver_id === b.driver_id}
                                value={activeDrivers.find(d => d.driver_id === newUserModal.driver_id) || null}
                                onChange={(_, selected) => setNewUserModal(prev => ({ ...prev, driver_id: selected?.driver_id || '' }))}
                                renderInput={(params) => (
                                    <TextField {...params} label="Conductor vinculado" helperText="Este acceso quedará ligado a este Conductor de IMA Manager." />
                                )}
                            />
                        )}
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleCloseNewUser}>Cancelar</Button>
                    <Button variant="contained" onClick={handleCreateUser}>Guardar</Button>
                </DialogActions>
            </Dialog>

            <Snackbar open={snackbar.open} autoHideDuration={4000} onClose={handleCloseSnackbar}>
                <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} sx={{ width: '100%' }}>{snackbar.message}</Alert>
            </Snackbar>

            {/* MODAL GESTOR DE EQUIPOS MEJORADO */}
            <Dialog open={teamsModalOpen} onClose={() => setTeamsModalOpen(false)} maxWidth="md" fullWidth>
                <DialogTitle>Gestor de Equipos (Teams)</DialogTitle>
                <DialogContent dividers sx={{ backgroundColor: '#f9fafb', p: 3 }}>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3}>
                        
                        {/* Panel Izquierdo: Lista y Edición de Equipos */}
                        <Box sx={{ width: { xs: '100%', sm: '40%' }, backgroundColor: '#fff', p: 2, borderRadius: 2, boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
                            <Typography variant="subtitle1" fontWeight="bold" mb={2} color="primary">
                                {editingTeamId ? '✏️ Editar Equipo' : '➕ Crear Equipo'}
                            </Typography>
                            <Stack spacing={1.5} mb={3}>
                                <TextField size="small" label="Nombre (Ej. Team A)" value={newTeamForm.name} onChange={e => setNewTeamForm({...newTeamForm, name: e.target.value})} />
                                <TextField size="small" label="Descripción (Opcional)" value={newTeamForm.description} onChange={e => setNewTeamForm({...newTeamForm, description: e.target.value})} />
                                
                                {editingTeamId ? (
                                    <Stack direction="row" spacing={1}>
                                        <Button variant="contained" size="small" fullWidth onClick={handleUpdateTeam}>Actualizar</Button>
                                        <Button variant="outlined" size="small" fullWidth onClick={handleCancelEdit} color="inherit">Cancelar</Button>
                                    </Stack>
                                ) : (
                                    <Button variant="contained" size="small" onClick={handleCreateTeam}>Agregar Equipo</Button>
                                )}
                            </Stack>

                            <Divider sx={{ mb: 2 }} />
                            <Typography variant="subtitle2" fontWeight="bold" color="text.secondary" mb={1}>Equipos Existentes</Typography>
                            
                            <List dense sx={{ border: '1px solid #e0e0e0', borderRadius: 1, maxHeight: 250, overflow: 'auto', bgcolor: '#fafafa' }}>
                                {teamsList.length === 0 && <Typography variant="caption" sx={{ p: 2, display: 'block', textAlign: 'center', color: 'text.secondary' }}>No hay equipos creados</Typography>}
                                {teamsList.map(t => (
                                    <ListItem 
                                        key={t.team_id} 
                                        selected={selectedTeamId === t.team_id}
                                        sx={{ 
                                            transition: '0.2s', 
                                            '&.Mui-selected': { backgroundColor: 'primary.light', color: 'primary.contrastText' },
                                            '&:hover': { backgroundColor: 'action.hover' }
                                        }}
                                        secondaryAction={
                                            <Stack direction="row" spacing={0.5}>
                                                <IconButton edge="end" size="small" onClick={(e) => { e.stopPropagation(); handleEditClick(t); }}>
                                                    <EditIcon fontSize="small" sx={{ color: selectedTeamId === t.team_id ? '#fff' : 'action.active' }} />
                                                </IconButton>
                                                <IconButton edge="end" size="small" onClick={(e) => { e.stopPropagation(); setTeamToDelete(t.team_id); }}>
                                                    <DeleteIcon fontSize="small" sx={{ color: selectedTeamId === t.team_id ? '#ffcdd2' : 'error.main' }} />
                                                </IconButton>
                                            </Stack>
                                        }
                                    >
                                        <ListItemText 
                                            primary={t.name} 
                                            secondary={t.description} 
                                            primaryTypographyProps={{ fontWeight: selectedTeamId === t.team_id ? 'bold' : 'normal' }}
                                            secondaryTypographyProps={{ color: selectedTeamId === t.team_id ? 'inherit' : 'text.secondary', noWrap: true, sx: { opacity: 0.8 } }}
                                            sx={{ cursor: 'pointer', pr: 6 }} 
                                            onClick={() => handleSelectTeam(t.team_id)} 
                                        />
                                    </ListItem>
                                ))}
                            </List>
                        </Box>

                        {/* Panel Derecho: Asignación de Usuarios Inteligente */}
                        <Box sx={{ width: { xs: '100%', sm: '60%' }, backgroundColor: '#fff', p: 2, borderRadius: 2, boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
                            {!selectedTeamId ? (
                                <Box display="flex" flexDirection="column" alignItems="center" justifyContent="center" height="100%" opacity={0.6}>
                                    <GroupIcon sx={{ fontSize: 60, color: 'text.secondary', mb: 2 }} />
                                    <Typography color="text.secondary" textAlign="center">Selecciona un equipo de la izquierda <br/> para gestionar sus integrantes.</Typography>
                                </Box>
                            ) : (
                                <>
                                    <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                                        <Box display="flex" alignItems="center" gap={1}>
                                            <Typography variant="h6" fontWeight="bold">Integrantes</Typography>
                                            <Chip label={`${teamMembers.length} asignados`} size="small" color="primary" />
                                        </Box>
                                        <Button variant="contained" color="success" size="small" onClick={handleSaveTeamMembers} sx={{ fontWeight: 'bold' }}>Guardar Cambios</Button>
                                    </Box>

                                    <TextField 
                                        fullWidth size="small" variant="outlined" placeholder="Buscar usuario..." sx={{ mb: 2 }}
                                        value={userSearchTerm} onChange={(e) => setUserSearchTerm(e.target.value)}
                                        InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }}
                                    />

                                    <List dense sx={{ border: '1px solid #e0e0e0', borderRadius: 1, maxHeight: 320, overflow: 'auto' }}>
                                        {allUsersList
                                            .filter(u => (u.name || u.user).toLowerCase().includes(userSearchTerm.toLowerCase()))
                                            .sort((a, b) => {
                                                // Magia: Mueve los usuarios seleccionados al principio de la lista
                                                const aSelected = teamMembers.includes(a.id);
                                                const bSelected = teamMembers.includes(b.id);
                                                if (aSelected && !bSelected) return -1;
                                                if (!aSelected && bSelected) return 1;
                                                return (a.name || a.user).localeCompare(b.name || b.user);
                                            })
                                            .map(u => {
                                            const isChecked = teamMembers.includes(u.id);
                                            return (
                                                <ListItem key={u.id} button onClick={() => handleToggleMember(u.id)} sx={{ bgcolor: isChecked ? 'rgba(25, 118, 210, 0.04)' : 'transparent' }}>
                                                    <Checkbox checked={isChecked} tabIndex={-1} disableRipple color="primary" />
                                                    <ListItemText 
                                                        primary={u.name || u.user} 
                                                        secondary={u.type} 
                                                        primaryTypographyProps={{ fontWeight: isChecked ? 'bold' : 'normal', color: isChecked ? 'primary.main' : 'text.primary' }} 
                                                    />
                                                </ListItem>
                                            )
                                        })}
                                        {allUsersList.filter(u => (u.name || u.user).toLowerCase().includes(userSearchTerm.toLowerCase())).length === 0 && (
                                            <Typography variant="body2" sx={{ p: 2, textAlign: 'center', color: 'text.secondary' }}>No se encontraron usuarios.</Typography>
                                        )}
                                    </List>
                                </>
                            )}
                        </Box>
                    </Stack>
                </DialogContent>
                <DialogActions sx={{ p: 2, backgroundColor: '#f9fafb' }}>
                    <Button onClick={() => setTeamsModalOpen(false)} sx={{ fontWeight: 'bold' }}>Cerrar Gestor</Button>
                </DialogActions>
            </Dialog>

            <Dialog open={!!teamToDelete} onClose={() => setTeamToDelete(null)} maxWidth="xs" fullWidth>
                <DialogTitle sx={{ color: '#d32f2f', fontWeight: 'bold' }}>Eliminar Equipo</DialogTitle>
                <DialogContent dividers>
                    <Typography>
                        ¿Estás seguro de que deseas eliminar este equipo? 
                        <br/><br/>
                        <b>Nota:</b> Los usuarios no se borrarán, solo se saldrán del equipo. 
                        Los viajes que pertenecían a este equipo quedarán "Libres" (visibles para todos).
                    </Typography>
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <Button onClick={() => setTeamToDelete(null)} color="inherit" sx={{ fontWeight: 'bold' }}>Cancelar</Button>
                    <Button variant="contained" color="error" onClick={confirmDeleteTeam} sx={{ fontWeight: 'bold' }}>Sí, Eliminar</Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default ProfileAccessManager;