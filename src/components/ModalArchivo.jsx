import React, { useState, useRef } from 'react';
import { archivoDelEvento, validarArchivo, GRUPOS_ARCHIVO } from '../shared/security';
import { CampoFecha, aTextoFecha, aFecha } from '../shared/ui';
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Typography } from '../shared/ui/piezas';
import { UploadFile as UploadFileIcon } from '../shared/ui/iconos';
import { COLOR } from '../shared/ui/tokens';
import { esImagen } from '../utils/tripFormConstants';

/**
 * Modal para subir o reemplazar un documento. Se reinicia solo al abrirse: si la
 * pantalla se vuelve a pintar mientras está abierto, el archivo elegido se conserva.
 *
 * @param {object} props Propiedades del modal.
 * @param {boolean} props.isOpen Si el modal se muestra.
 * @param {() => void} props.onClose Cierra el modal.
 * @param {(datos: { file: File, fileName: string, hasNewFile: true, vencimiento?: string }) => void} props.onSave Recibe el archivo elegido.
 * @param {string} [props.title] Título del modal.
 * @param {{ fileName?: string, url?: string, vencimiento?: string } | null} [props.valorActual] Documento ya guardado.
 * @param {boolean} [props.mostrarFechaVencimiento] Si pide fecha de vencimiento.
 * @param {string} [props.accept] Tipos de archivo admitidos, como en el atributo `accept`.
 * @returns {import("react").ReactElement | null} El modal, o nada si está cerrado.
 */
const ModalArchivo = ({ isOpen, onClose, onSave, title = "Subir/editar archivo", valorActual, mostrarFechaVencimiento = true, accept = "application/pdf" }) => {

  const [archivo, setArchivo] = useState(null);
  const [fechaVencimiento, setFechaVencimiento] = useState(new Date());
  const [previewUrl, setPreviewUrl] = useState(null);
  const [arrastrando, setArrastrando] = useState(false);
  const [aviso, setAviso] = useState('');
  const fileInputRef = useRef(null);

  const [estabaAbierto, setEstabaAbierto] = useState(false);

  if (isOpen !== estabaAbierto) {
    setEstabaAbierto(isOpen);
    if (isOpen) {
      setArchivo(null);
      setAviso('');
      setArrastrando(false);
      setPreviewUrl(valorActual?.url || null);
      setFechaVencimiento(aFecha(aTextoFecha(valorActual?.vencimiento)) ?? new Date());
    }
  }

  const grupoDelAccept = () => {
    if (accept.includes('pdf') && !accept.includes('image')) return GRUPOS_ARCHIVO.SOLO_PDF;
    if (accept.includes('image') && !accept.includes('pdf')) return GRUPOS_ARCHIVO.IMAGEN;
    return GRUPOS_ARCHIVO.DOCUMENTO;
  };

  const usarArchivo = (file) => {
    setArchivo(file);
    setAviso('');
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleArchivoChange = async (e) => {
    const file = await archivoDelEvento(e, { grupo: grupoDelAccept() });
    if (file) usarArchivo(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setArrastrando(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setArrastrando(false);
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    setArrastrando(false);
    const file = e.dataTransfer.files[0];
    if (!file) return;
    const resultado = await validarArchivo(file, { grupo: grupoDelAccept() });
    if (resultado.valido) usarArchivo(file);
    else setAviso(`${file.name}: ${resultado.motivo}`);
  };

  const handleGuardar = () => {
    if (!archivo) {
      setAviso(valorActual?.fileName
        ? 'Para reemplazar el documento, selecciona o arrastra el archivo nuevo.'
        : 'Selecciona o arrastra el archivo que quieres subir.');
      return;
    }
    if (mostrarFechaVencimiento && !fechaVencimiento) {
      setAviso('Selecciona la fecha de vencimiento.');
      return;
    }
    const dataToSave = {
      file: archivo,
      fileName: archivo.name,
      hasNewFile: true,
    };
    if (mostrarFechaVencimiento) {
      dataToSave.vencimiento = aTextoFecha(fechaVencimiento);
    }
    onSave(dataToSave);
    onClose();
  };

  const handleBrowseClick = () => {
    fileInputRef.current.click();
  };

  if (!isOpen) return null;

  const mostrarComoImagen = archivo
    ? archivo.type.startsWith('image/')
    : esImagen(valorActual?.fileName || previewUrl);

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth aria-label={title}>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          {mostrarFechaVencimiento && (
            <CampoFecha label="Fecha de vencimiento" value={fechaVencimiento} onChange={(date) => setFechaVencimiento(date)} />
          )}

          <Box
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            sx={{
              p: 3,
              borderRadius: '8px',
              border: `1px dashed ${arrastrando ? COLOR.ENLACE : COLOR.BORDE_FUERTE}`,
              bgcolor: arrastrando ? COLOR.ACCION_SUAVE : COLOR.LIENZO,
              textAlign: 'center',
              transition: 'background-color 0.15s, border-color 0.15s',
            }}
          >
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>Arrastra aquí el archivo o selecciónalo</Typography>
            <Button variant="outlined" startIcon={<UploadFileIcon />} onClick={handleBrowseClick}>
              {valorActual?.fileName ? 'Seleccionar archivo nuevo' : 'Seleccionar archivo'}
            </Button>

            {(archivo || valorActual?.fileName) && (
              <Typography variant="body2" sx={{ mt: 1.5, wordBreak: 'break-all' }}>
                {archivo ? 'Archivo nuevo: ' : 'Archivo actual: '}
                <strong>{archivo ? archivo.name : valorActual.fileName}</strong>
              </Typography>
            )}
            <input type="file" ref={fileInputRef} onChange={handleArchivoChange} style={{ display: 'none' }} accept={accept} />
          </Box>

          {previewUrl && (
            <Box sx={{ borderRadius: '8px', overflow: 'hidden', border: `1px solid ${COLOR.BORDE}`, '& img': { display: 'block', maxWidth: '100%', maxHeight: '40vh', mx: 'auto', objectFit: 'contain' }, '& iframe': { display: 'block', border: 0, width: '100%', height: 'min(400px, 40vh)' } }}>
              {mostrarComoImagen
                ? <img src={previewUrl} alt="Vista previa" />
                : <iframe src={previewUrl} title="Vista previa" />}
            </Box>
          )}

          {aviso && <Alert severity="error">{aviso}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancelar</Button>
        <Button variant="contained" onClick={handleGuardar}>{valorActual?.fileName ? 'Reemplazar' : 'Subir'}</Button>
      </DialogActions>
    </Dialog>
  );
};

export default ModalArchivo;
