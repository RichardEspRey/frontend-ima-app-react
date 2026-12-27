import React, { useEffect, useState } from 'react';
import {
    Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography,
    Stack, ToggleButtonGroup, ToggleButton, Box, IconButton
} from '@/components/ui/piezas';
import { Close as CloseIcon, Inventory2Outlined as Inventory2OutlinedIcon } from './ui/iconos';

const STATUS_OPTIONS_BY_COUNTRY = {
    US: ['Impo', 'Vacio'],
    MX: ['Impo', 'Expo', 'Vacio'],
};

const AlmostOverCajaModal = ({ open, tripNumber, countryCode, saving, onCancel, onConfirm }) => {
    const [status, setStatus] = useState('');

    const options = STATUS_OPTIONS_BY_COUNTRY[countryCode] || STATUS_OPTIONS_BY_COUNTRY.MX;

    useEffect(() => {
        if (open) setStatus('');
    }, [open]);

    const handleConfirm = () => {
        if (!status) return;
        onConfirm(status);
    };

    return (
        <Dialog open={open} onClose={!saving ? onCancel : undefined} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: '8px' } }}>
            <DialogTitle sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', pb: 1 }}>
                <Box>
                    <Typography variant="overline" sx={{ color: 'var(--fg-subtle)', fontWeight: 600, fontSize: '0.72rem' }}>
                        Marcar Almost Over
                    </Typography>
                    <Typography variant="h6" fontWeight={650} color="var(--fg)" sx={{ mt: 0.25 }}>
                        Viaje #{tripNumber}
                    </Typography>
                </Box>
                <IconButton aria-label="Cerrar" onClick={onCancel} disabled={saving} sx={{ color: 'var(--fg-subtle)' }}>
                    <CloseIcon />
                </IconButton>
            </DialogTitle>
            <DialogContent>
                <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5 }}>
                    <Inventory2OutlinedIcon sx={{ fontSize: 18, color: 'var(--fg-subtle)' }} />
                    <Typography variant="body2" fontWeight={600} color="var(--fg-2)">
                        Estatus de la caja
                    </Typography>
                </Stack>
                <ToggleButtonGroup
                    value={status}
                    exclusive
                    fullWidth
                    onChange={(e, val) => { if (val) setStatus(val); }}
                    sx={{
                        '& .ImaToggleButton-root': {
                            textTransform: 'none', fontWeight: 600, fontSize: '0.85rem',
                            py: 1, color: 'var(--fg-subtle)', borderColor: 'var(--line)',
                            '&.Ima-selected': { bgcolor: 'var(--accion)', color: '#fff', '&:hover': { bgcolor: 'var(--accion-hover)' } },
                        },
                    }}
                >
                    {options.map((opt) => (
                        <ToggleButton key={opt} value={opt}>{opt}</ToggleButton>
                    ))}
                </ToggleButtonGroup>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2.5, pt: 1 }}>
                <Button onClick={onCancel} disabled={saving} color="inherit" sx={{ textTransform: 'none', fontWeight: 600 }}>
                    Cancelar
                </Button>
                <Button
                    variant="contained"
                    onClick={handleConfirm}
                    loading={saving} textoCargando="Enviando…" disabled={!status}
                    sx={{
                        bgcolor: 'var(--accion)', fontWeight: 600, borderRadius: 2, px: 3, textTransform: 'none', boxShadow: 'none',
                        '&:hover': { bgcolor: 'var(--accion-hover)', boxShadow: '0 6px 16px rgba(15,23,42,0.22)' },
                    }}
                >
                    Enviar
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default AlmostOverCajaModal;
