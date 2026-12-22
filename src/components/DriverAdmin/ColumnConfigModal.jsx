import React from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography, Box, Chip, IconButton } from '@/components/ui/piezas';
import { CheckCircle as CheckCircleIcon, Close as CloseIcon } from '../ui/iconos';

const ColumnConfigModal = ({ open, onClose, configFields, toggleColumnVisibility }) => {
    return (
        <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
            <DialogTitle sx={{ fontWeight: 650, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                Mostrar Columnas
                <IconButton onClick={onClose} size="small" sx={{ color: 'text.secondary' }}>
                    <CloseIcon />
                </IconButton>
            </DialogTitle>
            <DialogContent>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                    Toca las etiquetas para encender o apagar columnas. Los campos en azul están visibles actualmente. Este cambio aplica para todos los usuarios de inmediato.
                </Typography>
                
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
                    {configFields.map(req => {
                        const isVisible = !Number(req.oculto_en_tabla);
                        return (
                            <Chip 
                                key={req.key_name}
                                label={req.label}
                                onClick={() => toggleColumnVisibility(req.key_name)}
                                color={isVisible ? "primary" : "default"}
                                variant={isVisible ? "filled" : "outlined"}
                                icon={isVisible ? <CheckCircleIcon /> : undefined}
                                sx={{ fontWeight: 600, fontSize: '0.85rem', py: 1, transition: 'all 0.2s', '&:hover': { transform: 'scale(1.05)' } }}
                            />
                        );
                    })}
                </Box>
            </DialogContent>
            <DialogActions sx={{ p: 2, bgcolor: 'var(--surface-2)', borderTop: '1px solid var(--line)' }}>
                <Button onClick={onClose} variant="contained" disableElevation sx={{ bgcolor: 'var(--accion)' }}>Aplicar Cambios</Button>
            </DialogActions>
        </Dialog>
    );
};

export default ColumnConfigModal;