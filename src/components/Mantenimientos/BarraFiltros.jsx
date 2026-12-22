import { Button, Paper, Stack, Typography } from '@/components/ui/piezas';

const BarraFiltros = ({ children, hayFiltros, onLimpiar, resumen }) => (
    <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
        <Stack direction="row" gap={1.5} flexWrap="wrap" alignItems="flex-end">
            {children}
            <Stack direction="row" alignItems="center" gap={1.5} sx={{ ml: 'auto', minHeight: 36 }}>
                {resumen && <Typography variant="body2" color="var(--fg-muted)">{resumen}</Typography>}
                <Button disabled={!hayFiltros} onClick={onLimpiar}>Limpiar</Button>
            </Stack>
        </Stack>
    </Paper>
);

export default BarraFiltros;
