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
} from '../shared/ui/piezas';
import { CloudUpload as CloudUploadIcon, Delete as DeleteIcon } from '../shared/ui/iconos';
import { archivoDelEvento } from '../shared/security';
import { COLOR } from '../shared/ui/tokens';

const apiHost = import.meta.env.VITE_API_HOST;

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

    const serverUrl = filename ? `${apiHost}/Uploads/Safety/${filename}` : null;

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
            const fd = new FormData();
            fd.append('op', 'upload_doc');
            fd.append('trip_id', tripId);
            fd.append('doc_type', docType);
            fd.append('file', fileToUpload);
            const res = await fetch(`${apiHost}/safety.php`, { method: 'POST', body: fd });
            const json = await res.json();
            if (json.status === 'success') {
                onUploadSuccess?.();
                onClose();
            } else {
                setError(json.message || 'No se pudo subir el documento.');
            }
        } catch {
            setError('No se pudo subir el documento. Revisa tu conexión.');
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
            const fd = new FormData();
            fd.append('op', 'delete_doc');
            fd.append('trip_id', tripId);
            fd.append('doc_type', docType);
            const res = await fetch(`${apiHost}/safety.php`, { method: 'POST', body: fd });
            const json = await res.json();
            if (json.status === 'success') {
                onDeleteSuccess?.();
                onClose();
            } else {
                setError(json.message || 'No se pudo eliminar el documento.');
            }
        } catch {
            setError('No se pudo eliminar. Revisa tu conexión.');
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
