import { useState } from 'react';
import {
    Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography,
} from '@/components/ui/piezas';
import { PersonOff as PersonOffIcon, PersonAddAlt1 as PersonAddIcon } from './ui/iconos';
import {
    MINIMO_MOTIVO, esAdmin, estaActivo, motivoParaNoDarDeBaja, motivoParaNoReactivar, motivoValido, textoDeBaja,
} from '../utils/bajaUsuarios';

const ZonaDeBaja = ({ actor, usuario, usuarios, onDarDeBaja, onReactivar }) => {
    const [abierto, setAbierto] = useState(false);
    const [motivo, setMotivo] = useState('');
    const [guardando, setGuardando] = useState(false);

    if (!usuario || !esAdmin(actor)) return null;

    const activo = estaActivo(usuario);
    const bloqueo = activo ? motivoParaNoDarDeBaja(actor, usuario, usuarios) : motivoParaNoReactivar(actor, usuario);

    const cerrar = () => {
        if (guardando) return;
        setAbierto(false);
        setMotivo('');
    };

    const confirmarBaja = async () => {
        if (!motivoValido(motivo)) return;
        setGuardando(true);
        const ok = await onDarDeBaja(usuario.id, motivo);
        setGuardando(false);
        if (ok) {
            setAbierto(false);
            setMotivo('');
        }
    };

    const reactivar = async () => {
        setGuardando(true);
        await onReactivar(usuario.id);
        setGuardando(false);
    };

    return (
        <Box sx={{ mt: 4, p: 2, borderRadius: 2, border: '1px solid', borderColor: activo ? 'var(--red-200)' : 'var(--line)', bgcolor: activo ? 'var(--red-50)' : 'var(--surface-2)' }}>
            {activo ? (
                <Stack spacing={1.5}>
                    <Box>
                        <Typography variant="subtitle2" fontWeight={650} color="var(--red-800)">Dar de baja</Typography>
                        <Typography variant="caption" color="var(--red-900)">
                            Para quien ya no trabaja en IMA. No podrá entrar a la app de escritorio ni a la móvil, y si tiene la sesión abierta se le cierra. Sus gastos, viajes y la bitácora se conservan, y se puede reactivar.
                        </Typography>
                    </Box>
                    {bloqueo && <Typography variant="caption" color="var(--fg-subtle)">{bloqueo}</Typography>}
                    <Button
                        variant="outlined"
                        color="error"
                        startIcon={<PersonOffIcon />}
                        disabled={Boolean(bloqueo)}
                        onClick={() => setAbierto(true)}
                        sx={{ fontWeight: 600, borderRadius: 2, textTransform: 'none', alignSelf: 'flex-start' }}
                    >
                        Dar de baja
                    </Button>
                </Stack>
            ) : (
                <Stack spacing={1.5}>
                    <Alert severity="warning" sx={{ borderRadius: 2 }}>
                        <Typography variant="body2" fontWeight={600}>{textoDeBaja(usuario)}</Typography>
                        {usuario.baja_motivo && <Typography variant="caption">Motivo: {usuario.baja_motivo}</Typography>}
                    </Alert>
                    {bloqueo && <Typography variant="caption" color="var(--fg-subtle)">{bloqueo}</Typography>}
                    <Button
                        variant="contained"
                        startIcon={guardando ? <CircularProgress size={16} color="inherit" /> : <PersonAddIcon />}
                        disabled={Boolean(bloqueo) || guardando}
                        onClick={reactivar}
                        sx={{ bgcolor: 'var(--accion)', fontWeight: 600, borderRadius: 2, textTransform: 'none', boxShadow: 'none', alignSelf: 'flex-start', '&:hover': { bgcolor: 'var(--accion-hover)' } }}
                    >
                        Reactivar cuenta
                    </Button>
                </Stack>
            )}

            <Dialog open={abierto} onClose={cerrar} maxWidth="xs" fullWidth>
                <DialogTitle sx={{ fontWeight: 650 }}>¿Dar de baja a {usuario.name}?</DialogTitle>
                <DialogContent>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        Ya no podrá iniciar sesión. Sus permisos se guardan por si se reactiva.
                    </Typography>
                    <TextField
                        autoFocus
                        fullWidth
                        multiline
                        minRows={2}
                        label="Motivo"
                        placeholder="Ej. Renunció el 12 de diciembre"
                        value={motivo}
                        onChange={(e) => setMotivo(e.target.value.slice(0, 255))}
                        helperText={motivoValido(motivo) ? `${motivo.length}/255` : `Escribe al menos ${MINIMO_MOTIVO} letras`}
                    />
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <Button onClick={cerrar} color="inherit" disabled={guardando} sx={{ textTransform: 'none', fontWeight: 600 }}>Cancelar</Button>
                    <Button
                        variant="contained"
                        color="error"
                        onClick={confirmarBaja}
                        disabled={!motivoValido(motivo) || guardando}
                        startIcon={guardando ? <CircularProgress size={16} color="inherit" /> : <PersonOffIcon />}
                        sx={{ textTransform: 'none', fontWeight: 600 }}
                    >
                        Dar de baja
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default ZonaDeBaja;
