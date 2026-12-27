import {
  Box, Stack, Chip, IconButton, Tooltip
} from "@/components/ui/piezas";

import {
  ErrorOutline as ErrorOutlineIcon, CloudUpload as CloudUploadIcon, Visibility as VisibilityIcon,
  CheckCircle as CheckCircleIcon,
} from './ui/iconos';

import { CHIP_OK_SX, CHIP_DANGER_SX, ICON_BTN_SX } from '../styles/estilosTabla';
import { Estado } from '@/components/ui/estado';

export const DocumentCell = ({ isUploaded, docName, onUpload, onView }) => {
    return (
        <Stack direction="row" alignItems="center" spacing={1.5}>
            {isUploaded ? (
                <Estado forma="bien" className="min-w-[92px]">Subido</Estado>
            ) : (
                <Estado forma="espera" tono="rojo" className="min-w-[92px]">Falta</Estado>
            )}

            <Box sx={{ display: 'flex', gap: 0.5 }}>
                {isUploaded && (
                    <Tooltip title={`Ver ${docName}`}>
                        <IconButton size="small" onClick={onView} sx={ICON_BTN_SX}>
                            <VisibilityIcon fontSize="small" />
                        </IconButton>
                    </Tooltip>
                )}
                <Tooltip title={`Subir ${docName}`}>
                    <IconButton size="small" onClick={onUpload} sx={ICON_BTN_SX}>
                        <CloudUploadIcon fontSize="small" />
                    </IconButton>
                </Tooltip>
            </Box>
        </Stack>
    );
};
