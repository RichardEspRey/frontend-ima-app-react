import { Box, Button, Paper, Stack, Typography } from '@mui/material';
import { FilterAltOffOutlined as FilterAltOffOutlinedIcon } from '../ui/iconos';

import { CARD_SX, SECTION_LABEL_SX } from '../../styles/estilosTabla';

/**
 * El marco de los filtros, igual en las dos pestañas.
 *
 * Cada panel pone sus propios campos; lo que se comparte es el encabezado, el
 * acomodo y el botón de limpiar, para que las dos listas se busquen igual.
 */
const BarraFiltros = ({ children, hayFiltros, onLimpiar, resumen }) => (
    <Paper elevation={0} sx={{ ...CARD_SX, mb: 2.5, bgcolor: 'var(--surface)' }}>
        <Stack direction="row" justifyContent="space-between" alignItems="baseline" sx={{ mb: 1.5 }}>
            <Typography variant="overline" sx={SECTION_LABEL_SX}>Filtros de búsqueda</Typography>
            {resumen && (
                <Typography variant="caption" color="var(--fg-subtle)">{resumen}</Typography>
            )}
        </Stack>

        <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap alignItems="center">
            {children}

            <Box sx={{ flexGrow: 1 }} />

            <Button
                size="small"
                color="inherit"
                startIcon={<FilterAltOffOutlinedIcon />}
                disabled={!hayFiltros}
                onClick={onLimpiar}
                sx={{ textTransform: 'none', fontWeight: 600, color: 'var(--fg-muted)' }}
            >
                Limpiar
            </Button>
        </Stack>
    </Paper>
);

export default BarraFiltros;
