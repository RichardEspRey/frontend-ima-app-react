import { Paper, Box, Typography, IconButton } from '../../../../shared/ui/piezas';
import { UploadFile as UploadFileIcon } from '../../../../shared/ui/iconos';

/**
 * Botón para subir un documento, que indica si ya está cargado.
 *
 * @param {object} props Propiedades del componente.
 * @param {string} props.label Texto del botón.
 * @param {(object|null)} props.doc El documento, si ya hay uno.
 * @param {Function} props.onClick Se llama al hacer clic.
 * @returns {object} El componente renderizado.
 */
const DocButton = ({ label, doc, onClick }) => {
    return (
        <Paper variant="outlined" sx={{ p: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderColor: doc ? 'success.main' : 'divider' }}>
            <Box sx={{ overflow: 'hidden', mr: 1 }}>
                <Typography variant="caption" fontWeight={600} display="block" color="text.secondary">
                    {label}
                </Typography>
                <Typography variant="caption" noWrap display="block" color={doc ? 'text.primary' : 'text.disabled'}>
                    {doc ? (doc.fileName || doc.name) : 'Sin archivo'}
                </Typography>
            </Box>
            <IconButton size="small" color={doc ? "success" : "primary"} onClick={onClick}>
                <UploadFileIcon fontSize="small" />
            </IconButton>
        </Paper>
    );
};

export default DocButton;