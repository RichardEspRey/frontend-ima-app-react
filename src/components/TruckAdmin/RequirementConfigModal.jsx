import React from 'react';
import { Dialog, DialogTitle, DialogContent, Stack, Box, Typography, Chip, Divider, TextField, Grid, MenuItem, FormControlLabel, Switch, Button, IconButton } from '@/components/ui/piezas';
import { Close as CloseIcon } from '../ui/iconos';

const RequirementConfigModal = ({ open, onClose, configFields, newField, setNewField, handleCreateField, handleDeleteField }) => {
    return (
        <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
            <DialogTitle sx={{ fontWeight: 650, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                Configurar requisitos de camión
                <IconButton aria-label="Cerrar" onClick={onClose} size="small" sx={{ color: 'text.secondary' }}>
                    <CloseIcon />
                </IconButton>
            </DialogTitle>
            <DialogContent>
                <Stack spacing={3} sx={{ mt: 1 }}>
                    <Box sx={{ bgcolor: 'var(--surface-2)', p: 2, borderRadius: 2, border: '1px solid var(--line)' }}>
                        <Typography variant="subtitle2" fontWeight={600} mb={1}>Requisitos activos:</Typography>
                        <Stack direction="row" flexWrap="wrap" gap={1}>
                            {configFields.map(f => (
                                <Chip key={f.key_name} label={f.label} onDelete={() => handleDeleteField(f.key_name, f.label)} size="small" color="primary" variant="outlined" />
                            ))}
                        </Stack>
                    </Box>
                    <Divider />
                    <Typography variant="subtitle2" fontWeight={600}>Crear nuevo requisito</Typography>
                    <TextField label="Nombre del requisito" fullWidth size="small" value={newField.label} onChange={(e) => setNewField({...newField, label: e.target.value})} placeholder="Ej. Tarjeta de Circulación" />
                    <Grid container spacing={2}>
                        <Grid size={{ xs: 6 }}>
                            <TextField select label="Categoría (Región)" size="small" fullWidth value={newField.categoria} onChange={(e) => setNewField({...newField, categoria: e.target.value})}>
                                <MenuItem value="USA">USA</MenuItem>
                                <MenuItem value="MEX">MEX</MenuItem>
                                <MenuItem value="Otros">Otros</MenuItem>
                            </TextField>
                        </Grid>
                        <Grid size={{ xs: 6 }}>
                            <TextField select label="Tipo de dato" size="small" fullWidth value={newField.tipo} onChange={(e) => setNewField({...newField, tipo: e.target.value})}>
                                <MenuItem value="file">Subir archivo</MenuItem>
                                <MenuItem value="text">Texto libre</MenuItem>
                            </TextField>
                        </Grid>
                    </Grid>
                    {newField.tipo === 'file' && (
                        <FormControlLabel control={<Switch checked={newField.tiene_vencimiento} onChange={(e) => setNewField({...newField, tiene_vencimiento: e.target.checked})} />} label="Requiere vencimiento" />
                    )}
                    <Button variant="contained" onClick={handleCreateField} disableElevation>Agregar al expediente</Button>
                </Stack>
            </DialogContent>
        </Dialog>
    );
};

export default RequirementConfigModal;