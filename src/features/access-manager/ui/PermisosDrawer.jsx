import React, { useState, useMemo, useEffect } from 'react';
import {
  Drawer,
  Box,
  Typography,
  IconButton,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Switch,
  Avatar,
  TextField,
  Chip,
  Stack,
  Collapse,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Divider,
  InputAdornment,
  Autocomplete,
} from '../../../shared/ui/piezas';
import { useConductoresActivos } from '../../../entities/driver';
import { TIPO_USUARIO_API, arbolMovil, estaActivo, permisosMovilesPara } from '../../../entities/user';
import { ZonaDeBaja } from './ZonaDeBaja';
import {
    Close as CloseIcon,
    Computer as ComputerIcon,
    PhoneAndroid as PhoneAndroidIcon,
    ManageAccounts as ManageAccountsIcon,
    Save as SaveIcon,
    Visibility as VisibilityIcon,
    VisibilityOff as VisibilityOffIcon,
    Security as SecurityIcon,
    SubdirectoryArrowRight as SubIcon,
    ExpandLess, ExpandMore,
    Search as SearchIcon
} from '../../../shared/ui/iconos';
import { COLOR } from '../../../shared/ui/tokens';
import { TarjetasEsqueleto, Pestanas } from '../../../shared/ui';

const COMPACT_GRID_THRESHOLD = 5;

const groupSubItems = (subItems) => {
    const result = [];
    let currentGroup = null;
    subItems.forEach((item) => {
        if (item.group) {
            if (!currentGroup || currentGroup.name !== item.group) {
                currentGroup = { name: item.group, isGroupLabel: true, subItems: [] };
                result.push(currentGroup);
            }
            currentGroup.subItems.push(item);
        } else {
            currentGroup = null;
            result.push(item);
        }
    });
    return result;
};

const countLeafFeatures = (node, desktopFeaturesMap) => {
    if (!node.subItems || node.subItems.length === 0) {
        const fd = desktopFeaturesMap[node.featureKey || node.name];
        return { total: 1, enabled: fd && Number(fd.enabled) === 1 ? 1 : 0 };
    }
    return node.subItems.reduce((acc, child) => {
        const r = countLeafFeatures(child, desktopFeaturesMap);
        return { total: acc.total + r.total, enabled: acc.enabled + r.enabled };
    }, { total: 0, enabled: 0 });
};

const CountBadge = ({ enabled, total }) => (
    <Chip
        label={`${enabled}/${total}`}
        size="small"
        sx={{
            height: 18, fontSize: '0.72rem', fontWeight: 600, ml: 1,
            bgcolor: enabled > 0 ? 'primary.main' : COLOR.BORDE,
            color: enabled > 0 ? COLOR.SOBRE_COLOR : 'text.secondary'
        }}
    />
);

const PermissionChip = ({ node, desktopFeaturesMap, onToggleFeature, userId, isParentAllowed, plataforma = 'Desktop' }) => {
    const featureData = desktopFeaturesMap[node.featureKey || node.name];
    const existInDB = !!featureData;
    const isAllowed = existInDB && Number(featureData.enabled) === 1;
    const disabled = !existInDB || !isParentAllowed;

    return (
        <Box
            onClick={() => !disabled && onToggleFeature(userId, featureData.feature_id, plataforma, !isAllowed)}
            sx={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1,
                minWidth: 168, maxWidth: 240, flex: '1 1 168px',
                px: 1.25, py: 0.5, borderRadius: 2,
                border: '1px solid', borderColor: isAllowed ? COLOR.INFO : COLOR.BORDE,
                bgcolor: isAllowed ? 'rgba(25, 118, 210, 0.06)' : COLOR.BLANCO,
                cursor: disabled ? 'default' : 'pointer',
                opacity: disabled ? 0.55 : 1,
                transition: 'all 0.15s',
                '&:hover': disabled ? {} : { borderColor: COLOR.INFO, bgcolor: 'rgba(25, 118, 210, 0.1)' },
            }}
        >
            <Box sx={{ minWidth: 0 }}>
                <Typography
                    variant="caption"
                    fontWeight={isAllowed ? 600 : 500}
                    color={isAllowed ? 'primary.main' : 'text.primary'}
                    sx={{ lineHeight: 1.2, wordBreak: 'break-word', display: 'block' }}
                    title={!existInDB ? 'Permiso sin registrar en el servidor' : undefined}
                >
                    {node.name}{!existInDB && ' ⚠'}
                </Typography>
                {!isAllowed && (
                    <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ lineHeight: 1.2, fontSize: '0.72rem', display: 'block' }}
                    >
                        No tiene permiso
                    </Typography>
                )}
            </Box>
            <Switch
                size="small"
                checked={isAllowed}
                disabled={disabled}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => existInDB && onToggleFeature(userId, featureData.feature_id, plataforma, e.target.checked)}
                color="primary"
            />
        </Box>
    );
};

const PermissionNode = ({ node, level, desktopFeaturesMap, onToggleFeature, userId, expandedSections, toggleSection, searchTerm, isParentAllowed = true, plataforma = 'Desktop' }) => {
    if (node.isGroupLabel) {
        const { enabled, total } = countLeafFeatures(node, desktopFeaturesMap);
        const allLeaf = node.subItems.every(child => !(child.subItems && child.subItems.length > 0));

        return (
            <React.Fragment>
                <ListItem sx={{ pl: 2 + (level * 4), py: 0.5, bgcolor: COLOR.RELLENO }}>
                    <ListItemText
                        primary={
                            <Stack direction="row" alignItems="center">
                                <Typography variant="overline" fontWeight={600} color="text.secondary" sx={{ fontSize: '0.72rem', letterSpacing: 0.4 }}>
                                    {node.name}
                                </Typography>
                                <CountBadge enabled={enabled} total={total} />
                            </Stack>
                        }
                    />
                </ListItem>
                {allLeaf ? (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, pl: 2 + (level * 4), pr: 2, pt: 1, pb: 1.5 }}>
                        {node.subItems.map(child => (
                            <PermissionChip
                                key={child.featureKey || child.name}
                                node={child}
                                desktopFeaturesMap={desktopFeaturesMap}
                                onToggleFeature={onToggleFeature}
                                userId={userId}
                                isParentAllowed={isParentAllowed}
                                plataforma={plataforma}
                            />
                        ))}
                    </Box>
                ) : (
                    node.subItems.map(child => (
                        <PermissionNode
                            key={child.featureKey || child.name}
                            node={child}
                            level={level + 1}
                            desktopFeaturesMap={desktopFeaturesMap}
                            onToggleFeature={onToggleFeature}
                            userId={userId}
                            expandedSections={expandedSections}
                            toggleSection={toggleSection}
                            searchTerm={searchTerm}
                            isParentAllowed={isParentAllowed}
                            plataforma={plataforma}
                        />
                    ))
                )}
            </React.Fragment>
        );
    }

    const hasSubItems = node.subItems && node.subItems.length > 0;
    const permissionKey = node.featureKey || node.name;

    const featureData = desktopFeaturesMap[permissionKey];
    const existInDB = !!featureData;
    const isAllowed = existInDB && Number(featureData.enabled) === 1;

    const isExpanded = expandedSections[permissionKey] || searchTerm.length > 0;

    const effectiveAllowed = isParentAllowed && isAllowed;
    const isRoot = level === 0;
    const displaySubItems = hasSubItems ? groupSubItems(node.subItems) : [];
    const leafCount = hasSubItems ? countLeafFeatures(node, desktopFeaturesMap) : null;
    const allDisplayLeaf = hasSubItems && displaySubItems.every(child => !(child.subItems && child.subItems.length > 0));
    const useCompactGrid = allDisplayLeaf && displaySubItems.length >= COMPACT_GRID_THRESHOLD;

    return (
        <React.Fragment>
            <ListItem
                divider={isRoot}
                onClick={hasSubItems ? () => toggleSection(permissionKey) : undefined}
                sx={{
                    pl: 2 + (level * 4), 
                    py: 1,
                    cursor: hasSubItems ? 'pointer' : 'default',
                    bgcolor: isAllowed ? COLOR.ACCION_SUAVE : 'transparent',
                    opacity: existInDB && isParentAllowed ? 1 : 0.6,
                    transition: 'all 0.2s'
                }}
            >
                <ListItemIcon sx={{ minWidth: 40 }}>
                    {isRoot ? (
                        <SecurityIcon color={isAllowed && isParentAllowed ? "primary" : "disabled"} />
                    ) : (
                        <SubIcon fontSize="small" color={isAllowed && isParentAllowed ? "action" : "disabled"} />
                    )}
                </ListItemIcon>

                <ListItemText
                    primary={
                        hasSubItems ? (
                            <Stack direction="row" alignItems="center">
                                <Typography variant={isRoot ? 'body1' : 'body2'} fontWeight={isRoot ? 500 : 400}>
                                    {node.name}
                                </Typography>
                                <CountBadge enabled={leafCount.enabled} total={leafCount.total} />
                            </Stack>
                        ) : node.name
                    }
                    secondary={!existInDB ? "Permiso sin registrar en el servidor" : (isRoot && hasSubItems ? "Desplegar opciones" : (node.description || (!node.route ? "Control de pestaña/vista" : "Acceso a pantalla")))}
                    primaryTypographyProps={hasSubItems ? undefined : { fontWeight: isRoot ? 500 : 400, variant: isRoot ? 'body1' : 'body2' }}
                    secondaryTypographyProps={{ variant: 'caption', color: !existInDB ? 'error.main' : 'textSecondary' }}
                />

                <Switch
                    size={isRoot ? "medium" : "small"} 
                    edge="end" 
                    checked={isAllowed}
                    disabled={!existInDB || !isParentAllowed}
                    onClick={(e) => e.stopPropagation()} 
                    onChange={(e) => existInDB && onToggleFeature(userId, featureData.feature_id, plataforma, e.target.checked)}
                    color="primary"
                />

                {hasSubItems && (
                    <IconButton aria-label={isExpanded ? 'Ocultar permisos' : 'Ver permisos'} aria-expanded={Boolean(isExpanded)} size="small" sx={{ ml: 1 }}>
                        {isExpanded ? <ExpandLess /> : <ExpandMore />}
                    </IconButton>
                )}
            </ListItem>

            {hasSubItems && (
                <Collapse in={isExpanded} timeout="auto" unmountOnExit>
                    {useCompactGrid ? (
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, pl: 2 + ((level + 1) * 4), pr: 2, pt: 1, pb: 1.5, bgcolor: isRoot ? COLOR.LIENZO : 'transparent' }}>
                            {displaySubItems.map(child => (
                                <PermissionChip
                                    key={child.featureKey || child.name}
                                    node={child}
                                    desktopFeaturesMap={desktopFeaturesMap}
                                    onToggleFeature={onToggleFeature}
                                    userId={userId}
                                    isParentAllowed={effectiveAllowed}
                                    plataforma={plataforma}
                                />
                            ))}
                        </Box>
                    ) : (
                        <List component="div" disablePadding sx={{ bgcolor: isRoot ? COLOR.LIENZO : 'transparent' }}>
                            {displaySubItems.map(child => (
                                <PermissionNode
                                    key={child.featureKey || child.name}
                                    node={child}
                                    level={level + 1}
                                    desktopFeaturesMap={desktopFeaturesMap}
                                    onToggleFeature={onToggleFeature}
                                    userId={userId}
                                    expandedSections={expandedSections}
                                    toggleSection={toggleSection}
                                    searchTerm={searchTerm}
                                    isParentAllowed={effectiveAllowed}
                                    plataforma={plataforma}
                                />
                            ))}
                        </List>
                    )}
                </Collapse>
            )}
        </React.Fragment>
    );
};

/**
 * Panel lateral para gestionar los datos y los permisos de un usuario.
 *
 * Los permisos van por plataforma —escritorio y móvil— porque la app móvil
 * consume los mismos endpoints con su propio juego de permisos. El árbol se
 * arma desde `menuItemsConfig`, así que una sección nueva del menú aparece aquí
 * sin tocar este archivo.
 *
 * @param {object} props Propiedades del componente.
 * @param {boolean} props.open Si el panel está visible.
 * @param {Function} props.handleClose Se llama al cerrar.
 * @param {object} props.user Usuario que se está gestionando.
 * @param {Array} props.featuresDesktop Permisos de escritorio del usuario.
 * @param {Array} props.featuresMobile Permisos móviles del usuario.
 * @param {boolean} props.featuresLoading Si los permisos siguen cargando.
 * @param {Function} props.onToggleFeature `(userId, featureId, plataforma, concedido)`.
 * @param {Function} props.onUpdateUser `(userId, datos)` al guardar los datos del usuario.
 * @param {Array} props.sectionsToManage Árbol del menú con las secciones a gestionar.
 * @param {boolean} [props.soloDrivers] Si quien edita solo administra Drivers: el tipo queda fijo.
 * @param {object} [props.actor] Usuario de la sesión, para la zona de baja.
 * @param {Array.<object>} [props.usuarios] Todos los usuarios, para contar Admins activos.
 * @param {Function} [props.onDarDeBaja] `(userId, motivo) => Promise<boolean>`.
 * @param {Function} [props.onReactivar] `(userId) => Promise<boolean>`.
 * @returns {object} El panel renderizado.
 */
const PermisosDrawer = ({
    open, handleClose, user, sectionsToManage,
    featuresDesktop, featuresMobile, featuresLoading, onToggleFeature,
    onUpdateUser, soloDrivers = false,
    actor, usuarios = [], onDarDeBaja, onReactivar,
}) => {
    const [activeTab, setActiveTab] = useState('datos');
    const [form, setForm] = useState({ name: '', user: '', pass: '', type: '', active: '1', driver_id: '', correo: '', fecha_ingreso: '' });
    const [showPass, setShowPass] = useState(false);
    const { data: activeDrivers = [] } = useConductoresActivos();

    const [searchTerm, setSearchTerm] = useState('');
    const [expandedSections, setExpandedSections] = useState({});

    useEffect(() => {
        if (user) {
            setForm({ name: user.name || '', user: user.user || '', pass: '', type: user.type || '', active: user.active ?? '1', driver_id: user.driver_id || '', correo: user.correo || '', fecha_ingreso: String(user.fecha_ingreso || '').slice(0, 10) });
        }
    }, [user]);

    const handleFormChange = (field) => (e) => setForm(prev => ({ ...prev, [field]: e.target.value }));
    const toggleSection = (sectionKey) => setExpandedSections(prev => ({ ...prev, [sectionKey]: !prev[sectionKey] }));
    const getInitials = (name) => name ? name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'U';

    const desktopFeaturesMap = useMemo(() => {
        const map = {};
        featuresDesktop.forEach(f => { map[f.feature_key] = f; });
        return map;
    }, [featuresDesktop]);

    const mobileFeaturesMap = useMemo(() => {
        const map = {};
        featuresMobile.forEach(f => { map[f.feature_key] = f; });
        return map;
    }, [featuresMobile]);

    const mobileSections = useMemo(() => arbolMovil(permisosMovilesPara(featuresMobile, user?.type)), [featuresMobile, user?.type]);

    const filteredDesktopSections = useMemo(() => {
        if (!sectionsToManage) return [];
        if (!searchTerm) return sectionsToManage;
        const lower = searchTerm.toLowerCase();
        
        const searchNode = (node) => {
            const match = node.name.toLowerCase().includes(lower);
            if (node.subItems) {
                const subMatches = node.subItems.filter(searchNode);
                if (match || subMatches.length > 0) return { ...node, subItems: subMatches.length > 0 ? subMatches : node.subItems };
            }
            return match ? node : null;
        };
        return sectionsToManage.map(searchNode).filter(Boolean);
    }, [sectionsToManage, searchTerm]);

    if (!user) return null;

    const esOperador = user.type === TIPO_USUARIO_API.DRIVER;
    const pestana = esOperador && activeTab === 'desktop' ? 'datos' : activeTab;

    return (
        <Drawer
            anchor="right"
            open={open}
            onClose={handleClose}
            PaperProps={{
                sx: { width: { xs: '100%', sm: 450 }, padding: 0, display: 'flex', flexDirection: 'column' }
            }}
        >
            <Box sx={{ p: 3, bgcolor: 'primary.main', color: 'white', flexShrink: 0 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                    <Stack direction="row" spacing={2} alignItems="center">
                        <Avatar sx={{ bgcolor: 'var(--surface)', color: 'primary.main', fontWeight: 650 }}>
                            {getInitials(user.name)}
                        </Avatar>
                        <Box>
                            <Typography variant="h6" lineHeight={1.2}>
                                {user.name}
                            </Typography>
                            <Typography variant="caption" sx={{ opacity: 0.8 }}>
                                {user.user}
                            </Typography>
                            <Stack direction="row" spacing={0.75} mt={0.5}>
                                <Chip
                                    label={user.rolVisible ?? user.type}
                                    size="small"
                                    sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: 'white', border: 'none' }}
                                />
                                {!estaActivo(user) && (
                                    <Chip label="Dado de baja" size="small" sx={{ bgcolor: COLOR.PELIGRO_BORDE, color: COLOR.PELIGRO, fontWeight: 600, border: 'none' }} />
                                )}
                            </Stack>
                        </Box>
                    </Stack>
                    <IconButton aria-label="Cerrar" onClick={handleClose} sx={{ color: 'white' }}>
                        <CloseIcon />
                    </IconButton>
                </Stack>
            </Box>

            <Box sx={{ borderBottom: 1, borderColor: 'divider', flexShrink: 0, px: 2, py: 1.5 }}>
                <Pestanas
                    valor={pestana}
                    onChange={setActiveTab}
                    pestanas={[
                      { id: 'datos', etiqueta: 'Datos', icono: <ManageAccountsIcon fontSize="small" /> },
                      ...(esOperador ? [] : [{ id: 'desktop', etiqueta: 'Desktop', icono: <ComputerIcon fontSize="small" /> }]),
                      { id: 'mobile', etiqueta: 'Mobile', icono: <PhoneAndroidIcon fontSize="small" /> },
                    ]}
                    sx={{ mb: 0 }}
                />
            </Box>

            <Box sx={{ flex: 1, overflowY: 'auto' }}>
                {pestana === 'datos' && (
                    <Box sx={{ p: 3 }}>
                        <Typography variant="overline" color="text.secondary" fontWeight={650}>
                            Información del usuario
                        </Typography>
                        <Divider sx={{ mb: 3, mt: 0.5 }} />

                        <Stack spacing={2.5}>
                            <TextField label="Nombre" value={form.name} onChange={handleFormChange('name')} fullWidth size="small" />
                            <TextField label="Usuario" value={form.user} onChange={handleFormChange('user')} fullWidth size="small" />
                            {!esOperador && (
                                <>
                                    <TextField label="Correo de la empresa" type="email" value={form.correo} onChange={handleFormChange('correo')} fullWidth size="small" placeholder="nombre@imaexpress.com" />
                                    <TextField label="Fecha de entrada" type="date" value={form.fecha_ingreso} onChange={handleFormChange('fecha_ingreso')} fullWidth size="small" slotProps={{ inputLabel: { shrink: true } }} />
                                </>
                            )}
                            <TextField
                                label="Contraseña" type={showPass ? 'text' : 'password'} value={form.pass} onChange={handleFormChange('pass')} fullWidth size="small" placeholder="Sin cambios" helperText="Deja el campo vacío para conservar la contraseña actual"
                                InputProps={{ endAdornment: (<InputAdornment position="end"><IconButton aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setShowPass(prev => !prev)} edge="end" size="small">{showPass ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}</IconButton></InputAdornment>) }}
                            />
                            <FormControl fullWidth size="small">
                                <InputLabel>Tipo</InputLabel>
                                <Select value={form.type} label="Tipo" onChange={handleFormChange('type')} disabled={soloDrivers}>
                                    {!soloDrivers && <MenuItem value="Administrativo">Usuario</MenuItem>}
                                    <MenuItem value="Driver">Operador</MenuItem>
                                </Select>
                            </FormControl>
                            {form.type === 'Driver' && (
                                <Autocomplete
                                    size="small"
                                    options={activeDrivers}
                                    getOptionLabel={(d) => d.nombre || ''}
                                    isOptionEqualToValue={(a, b) => String(a.driver_id) === String(b.driver_id)}
                                    value={activeDrivers.find(d => String(d.driver_id) === String(form.driver_id)) || null}
                                    onChange={(_, selected) => setForm(prev => ({ ...prev, driver_id: selected?.driver_id || '' }))}
                                    renderInput={(params) => (
                                        <TextField {...params} label="Conductor vinculado" helperText="Conductor de IMA Manager al que pertenece este acceso." />
                                    )}
                                />
                            )}
                            <Button variant="contained" startIcon={<SaveIcon />} onClick={() => onUpdateUser(user.id, form)} fullWidth>
                                Guardar
                            </Button>
                        </Stack>
                        <ZonaDeBaja actor={actor} usuario={user} usuarios={usuarios} onDarDeBaja={onDarDeBaja} onReactivar={onReactivar} />
                    </Box>
                )}

                {pestana === 'desktop' && (
                    featuresLoading ? <Box sx={{ p: 2 }}><TarjetasEsqueleto cantidad={5} alto={64} conIcono={false} /></Box> : (
                        <Box sx={{ p: 2 }}>
                            <TextField
                                fullWidth placeholder="Buscar permiso…" variant="outlined" size="small"
                                value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
                                InputProps={{ startAdornment: <SearchIcon color="action" sx={{ mr: 1 }} /> }}
                                sx={{ mb: 2 }}
                            />
                            <Typography variant="overline" color="text.secondary" fontWeight={650}>
                                Configuración de accesos
                            </Typography>
                            <List sx={{ width: '100%', bgcolor: 'background.paper' }}>
                                {filteredDesktopSections.map((section) => (
                                    <PermissionNode
                                        key={section.featureKey || section.name} node={section} level={0}
                                        desktopFeaturesMap={desktopFeaturesMap} onToggleFeature={onToggleFeature} userId={user.id}
                                        expandedSections={expandedSections} toggleSection={toggleSection} searchTerm={searchTerm}
                                    />
                                ))}
                            </List>
                        </Box>
                    )
                )}

                {pestana === 'mobile' && (
                    featuresLoading
                        ? <Box sx={{ p: 2 }}><TarjetasEsqueleto cantidad={5} alto={64} conIcono={false} /></Box>
                        : mobileSections.length === 0 ? (
                            <Box sx={{ p: 4, textAlign: 'center' }}>
                                <Typography color="text.secondary" variant="body2">No hay funcionalidades disponibles.</Typography>
                            </Box>
                        ) : (
                            <Box sx={{ p: 2 }}>
                                <Typography variant="overline" color="text.secondary" fontWeight={650}>
                                    Configuración de accesos
                                </Typography>
                                <List sx={{ width: '100%', bgcolor: 'background.paper' }}>
                                    {mobileSections.map((section) => (
                                        <PermissionNode
                                            key={section.featureKey || section.name} node={section} level={0}
                                            desktopFeaturesMap={mobileFeaturesMap} onToggleFeature={onToggleFeature} userId={user.id}
                                            expandedSections={expandedSections} toggleSection={toggleSection} searchTerm=""
                                            plataforma="Mobile"
                                        />
                                    ))}
                                </List>
                            </Box>
                        )
                )}
            </Box>
        </Drawer>
    );
};

export default PermisosDrawer;