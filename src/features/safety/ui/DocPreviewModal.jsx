import { useState, useEffect, useRef } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  CircularProgress,
  Alert,
} from '../../../shared/ui/piezas';
import { CloudUpload as CloudUploadIcon, Delete as DeleteIcon } from '../../../shared/ui/iconos';
import { archivoDelEvento } from '../../../shared/security';
import { COLOR } from '../../../shared/ui/tokens';
import { API_BASE } from '../../../shared/config/env';
import { mensajeDeError } from '../../../shared/api';
import { eliminarDocumentoSafety, subirDocumentoSafety } from '../../../entities/safety';

/**
 * Vista previa de un documento de cumplimiento, para subirlo, cambiarlo o quitarlo.
 *
 * @param {object} props Propiedades del componente.
 * @param {boolean} props.open Si se muestra.
 * @param {Function} props.onClose Cierra la ventana.
 * @param {(File|null)} props.file Archivo recién elegido.
 * @param {string} props.filename Nombre del archivo en el servidor.
 * @param {string} props.tripId El viaje.
 * @param {string} props.docType Tipo de documento.
 * @param {string} props.docName Nombre visible del documento.
 * @param {Function} props.onUploadSuccess Se llama al subirlo.
 * @param {Function} props.onDeleteSuccess Se llama al eliminarlo.
 * @returns {object} El componente renderizado.
 */
export const DocPreviewModal = ({ open, onClose, file, filename, tripId, docType, docName, onUploadSuccess, onDeleteSuccess }) => {
    const [pendingFile, setPendingFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [error, setError] = useState(null);
    const internalFileInputRef = useRef(null);

    useEffect(() => {
        if (!open) {
            setPendingFile(null);
            setPreviewUrl(null);
            setError(null);
        }
    }, [open]);

    useEffect(() => {
        const activeFile = pendingFile || file;
        if (!open || !activeFile) {
            if (!pendingFile && !file) setPreviewUrl(null);
            return;
        }
        const url = URL.createObjectURL(activeFile);
        setPreviewUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [open, file, pendingFile]);

    const serverUrl = filename ? `${API_BASE}/Uploads/Safety/${filename}` : null;

    const activeFile = pendingFile || file;
    const displayUrl = previewUrl || serverUrl;
    const displayName = activeFile?.name || filename || '';
    const isPdf = displayName.toLowerCase().endsWith('.pdf');

    const isServerFile = !!filename && !pendingFile && !file;

    const handleNewFileSelect = async (e) => {
        const f = await archivoDelEvento(e);
        if (f) setPendingFile(f);
    };

    const handleUpload = async () => {
        const fileToUpload = pendingFile || file;
        if (!fileToUpload) return;
        setUploading(true);
        setError(null);
        try {
            await subirDocumentoSafety({ tripId, tipo: docType, archivo: fileToUpload });
            onUploadSuccess?.();
            onClose();
        } catch (e) {
            setError(mensajeDeError(e, 'No se pudo subir el documento.'));
        } finally {
            setUploading(false);
        }
    };

    const handleDelete = async () => {
        if (pendingFile) {
            setPendingFile(null);
            return;
        }
        if (!filename) {
            onDeleteSuccess?.();
            onClose();
            return;
        }
        setDeleting(true);
        setError(null);
        try {
            await eliminarDocumentoSafety({ tripId, tipo: docType });
            onDeleteSuccess?.();
            onClose();
        } catch (e) {
            setError(mensajeDeError(e, 'No se pudo eliminar el documento.'));
        } finally {
            setDeleting(false);
        }
    };

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth="md"
            fullWidth
            slotProps={{ paper: { sx: { height: '85vh', display: 'flex', flexDirection: 'column' } } }}
        >
            <DialogTitle sx={{ fontWeight: 600, borderBottom: `1px solid ${COLOR.BORDE}`, pb: 1.5 }}>
                Vista previa — {docName}
            </DialogTitle>

            <DialogContent sx={{ p: 2, flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', gap: 2 }}>
                {error && (
                    <Alert severity="error" onClose={() => setError(null)}>
                        {error}
                    </Alert>
                )}

                <Box sx={{ flex: 1, border: `1px solid ${COLOR.BORDE}`, borderRadius: 1, overflow: 'hidden', bgcolor: COLOR.LIENZO }}>
                    {displayUrl ? (
                        isPdf ? (
                            <iframe src={displayUrl} width="100%" height="100%" style={{ border: 'none', display: 'block' }} title={docName} />
                        ) : (
                            <Box component="img" src={displayUrl} alt={docName} sx={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                        )
                    ) : (
                        <Box display="flex" alignItems="center" justifyContent="center" height="100%">
                            <Typography color="text.secondary">Sin previsualización</Typography>
                        </Box>
                    )}
                </Box>
            </DialogContent>

            <DialogActions sx={{ px: 3, py: 2, borderTop: `1px solid ${COLOR.BORDE}`, justifyContent: 'space-between' }}>
                <Button
                    variant="outlined"
                    color="error"
                    onClick={handleDelete}
                    disabled={uploading || deleting}
                    startIcon={deleting ? <CircularProgress size={16} color="inherit" /> : <DeleteIcon />}
                >
                    {deleting ? 'Eliminando…' : 'Eliminar'}
                </Button>

                <Box sx={{ display: 'flex', gap: 1 }}>
                    <Button onClick={onClose} disabled={uploading || deleting} color="inherit">
                        Cancelar
                    </Button>

                    {isServerFile && (
                        <>
                            <input
                                type="file"
                                ref={internalFileInputRef}
                                style={{ display: 'none' }}
                                accept=".pdf,.png,.jpg,.jpeg"
                                onChange={handleNewFileSelect}
                            />
                            <Button
                                variant="contained"
                                onClick={() => internalFileInputRef.current.click()}
                                startIcon={<CloudUploadIcon />}
                            >
                                Subir nuevo archivo
                            </Button>
                        </>
                    )}

                    {activeFile && (
                        <Button
                            variant="contained"
                            onClick={handleUpload}
                            disabled={uploading}
                            startIcon={uploading ? <CircularProgress size={16} color="inherit" /> : <CloudUploadIcon />}
                        >
                            {uploading ? 'Subiendo…' : filename ? 'Reemplazar documento' : 'Subir documento'}
                        </Button>
                    )}
                </Box>
            </DialogActions>
        </Dialog>
    );
};
