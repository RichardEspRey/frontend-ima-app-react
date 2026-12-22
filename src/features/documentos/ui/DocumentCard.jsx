import { Paper, Stack, Box, Chip, Typography, Button, Tooltip, IconButton } from '../../../shared/ui/piezas';
import { InsertDriveFileOutlined as InsertDriveFileOutlinedIcon, TextFields as TextFieldsIcon, EditOutlined as EditOutlinedIcon } from '../../../shared/ui/iconos';

/**
 * La ficha de un documento del expediente.
 *
 * Un requisito de texto se dibuja como un rectángulo con su valor; uno de
 * archivo, como una tarjeta con el estado de su vigencia.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.req El requisito que se exige.
 * @param {object} props.theme Los colores de su categoría.
 * @param {object} [props.val] Lo que hay guardado, si hay algo.
 * @param {Function} props.onEdit Abre la edición de ese documento.
 * @returns {object} La ficha renderizada.
 */
const DocumentCard = ({ req, theme, val, onEdit }) => {
    // 1. DISEÑO RECTANGULAR PARA INPUTS DE TEXTO (DATOS)
    if (req.tipo === 'text') {
        return (
            <Paper elevation={0} sx={{ p: 2, borderRadius: '8px', border: `1px solid ${theme.border}`, bgcolor: 'var(--surface)', borderLeft: `5px solid ${theme.color}`, display: 'flex', flexDirection: 'column', transition: 'all 0.2s ease', boxShadow: '0 2px 4px -1px rgb(0 0 0 / 0.05)', '&:hover': { transform: 'translateY(-2px)', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                    <Stack direction="row" spacing={1} alignItems="center">
                        <TextFieldsIcon sx={{ fontSize: 18, color: 'var(--fg-subtle)' }}/>
                        <Typography variant="subtitle2" fontWeight={650} color="var(--fg)" noWrap>{req.label}</Typography>
                    </Stack>
                    <Tooltip title={theme.status} arrow>
                        <Box sx={{ display: 'flex', alignItems: 'center' }}>{theme.icon}</Box>
                    </Tooltip>
                </Stack>

                <Box sx={{ bgcolor: val?.valor_texto ? 'var(--surface-2)' : 'var(--surface-3)', p: 1.5, borderRadius: 2, border: '1px dashed', borderColor: val?.valor_texto ? 'var(--line-strong)' : 'var(--line)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="body2" fontWeight={600} color={val?.valor_texto ? "var(--fg-2)" : "var(--fg-subtle)"} noWrap sx={{ flexGrow: 1, mr: 1 }}>
                        {val?.valor_texto || 'No registrado'}
                    </Typography>
                    <Tooltip title="Editar valor">
                        <IconButton size="small" onClick={onEdit} sx={{ color: 'var(--blue-500)', bgcolor: 'var(--blue-50)', '&:hover': { bgcolor: 'var(--blue-100)' } }}>
                            <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                    </Tooltip>
                </Box>
            </Paper>
        );
    }

    // 2. DISEÑO CLÁSICO PARA DOCUMENTOS (ARCHIVOS)
    return (
        <Paper elevation={0} sx={{ p: 2.5, borderRadius: '8px', border: `1px solid ${theme.border}`, bgcolor: 'var(--surface)', position: 'relative', overflow: 'hidden', height: '100%', display: 'flex', flexDirection: 'column', transition: 'all 0.2s ease', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)', '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}}>
            <Box sx={{ position: 'absolute', top: 0, left: 0, right: 0, height: 4, bgcolor: theme.color }} />
            <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 2 }}>
                <Box sx={{ p: 1, borderRadius: 2, bgcolor: theme.bg, display: 'flex' }}>{theme.icon}</Box>
                <Chip label={theme.status} size="small" sx={{ bgcolor: theme.bg, color: theme.color, fontWeight: 600, fontSize: '0.7rem' }} />
            </Stack>

            <Typography variant="subtitle1" fontWeight={650} color="var(--fg)" lineHeight={1.2} sx={{ mb: 1 }}>{req.label}</Typography>
            
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2, flexGrow: 1 }}>
                <InsertDriveFileOutlinedIcon sx={{ fontSize: 16, color: 'var(--fg-subtle)' }}/>
                <Typography variant="caption" color="var(--fg-subtle)" fontWeight={600}>Documento PDF/IMG {theme.dateText && ` • Vence: ${theme.dateText}`}</Typography>
            </Stack>

            <Button fullWidth variant="outlined" onClick={onEdit} startIcon={<EditOutlinedIcon />} sx={{ mt: 'auto', borderRadius: 2, textTransform: 'none', fontWeight: 600, color: 'var(--fg-muted)', borderColor: 'var(--line-strong)', '&:hover': { bgcolor: 'var(--surface-2)', borderColor: 'var(--line-strong)' } }}>
                Gestionar archivo
            </Button>
        </Paper>
    );
};

export default DocumentCard;