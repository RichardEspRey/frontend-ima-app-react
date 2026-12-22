import { Box, Typography, Stack, Button, InputLabel, Paper } from '../shared/ui/piezas';
import { COLOR } from '../shared/ui/tokens';

/**
 * Componente para subir y visualizar el estado de un documento de camión.
 */
const TruckInput = ({ label, documentKey, documentos, abrirModal, handleClear }) => {
    const doc = documentos[documentKey];
    
    const handleClearLocal = (e) => {
        e.stopPropagation();
        handleClear(documentKey); 
    };

    return (
        <Box sx={{ mb: 2 }}>
            <InputLabel sx={{ fontWeight: 600, mb: 0.5, fontSize: '0.9rem', color: 'text.primary' }}>{label}</InputLabel>
            
            <Stack direction="row" spacing={1} alignItems="center">
                <Button 
                    variant="outlined" 
                    onClick={() => abrirModal(documentKey)}
                    size="small"
                    sx={{ minWidth: '130px' }}
                >
                    Subir Documento
                </Button>
                
                {doc ? (
                    <Paper 
                        variant="outlined" 
                        sx={{ 
                            p: 1, 
                            flexGrow: 1, 
                            display: 'flex', 
                            alignItems: 'center', 
                            justifyContent: 'space-between',
                            bgcolor: COLOR.LIENZO
                        }}
                    >
                        <Typography variant="body2" color="primary" sx={{ flexGrow: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {doc.fileName} - Vence: {doc.vencimiento || 'N/A'}
                        </Typography>
                        <Button 
                            color="error" 
                            size="small" 
                            onClick={handleClearLocal}
                            sx={{ minWidth: 'unset', p: 0.5, ml: 1 }}
                        >
                            X
                        </Button>
                    </Paper>
                ) : (
                    <Typography variant="body2" color="text.secondary">Sin Archivo</Typography>
                )}
            </Stack>
        </Box>
    );
};

export default TruckInput;