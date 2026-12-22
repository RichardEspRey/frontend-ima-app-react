import { Box, Typography, Paper, Button, Stack } from '@/components/ui/piezas';
import { Tooltip } from 'react-tooltip';

const DocumentCard = ({ docKey, documento, getIconByFecha, abrirModalConDocumento }) => {
    const doc = documento[docKey];
    
    const StatusIconComponent = getIconByFecha(docKey); 
    
    const vencimiento = doc?.vencimiento 
        ? `Vence: ${new Date(doc.vencimiento).toLocaleDateString('es-MX')}` 
        : 'Sin Vencimiento';

    const docLabel = docKey === '2290' ? '2290' : docKey.replace('_', ' ');

    return (
        <Paper 
            variant="outlined"
            sx={{ 
                p: 2, 
                display: 'flex', 
                flexDirection: 'column', 
                height: '100%',
                justifyContent: 'space-between',
            }}
        >
            <Box>
                <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
                    <Typography variant="body1" fontWeight={600} sx={{ color: 'var(--fg)' }}>
                        {docLabel}
                    </Typography>
                </Stack>
                
                <Box sx={{ mt: 1, minHeight: '35px' }}>
                    {StatusIconComponent}
                </Box>
            </Box>

            <Stack direction="column" justifyContent="flex-start" alignItems="flex-start" sx={{ mt: 2 }}>
                <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
                    {vencimiento}
                </Typography>
                
                <Button 
                    variant={doc?.vencimiento ? 'outlined' : 'contained'}
                    size="small" 
                    onClick={() => abrirModalConDocumento(docKey)}
                    sx={{ mt: 1 }}
                >
                    {doc?.vencimiento ? 'Ver' : 'Subir'}
                </Button>
            </Stack>
        </Paper>
    );
};

export default DocumentCard;