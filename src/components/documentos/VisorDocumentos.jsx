import { useEffect, useState } from 'react';
import { ArrowSquareOutIcon } from '@phosphor-icons/react/dist/csr/ArrowSquareOut';
import { CaretLeftIcon } from '@phosphor-icons/react/dist/csr/CaretLeft';
import { CaretRightIcon } from '@phosphor-icons/react/dist/csr/CaretRight';
import { UploadSimpleIcon } from '@phosphor-icons/react/dist/csr/UploadSimple';
import { XIcon } from '@phosphor-icons/react/dist/csr/X';
import { Dialog } from '@/components/ui/piezas';
import { Button } from '@/components/ui/button';
import { nombreArchivo, vigenciaDocumento } from '../../utils/documentosViaje';
import { esImagen, getDocumentUrl } from '../../utils/tripFormConstants';

const apiHost = import.meta.env.VITE_API_HOST;

const Contenido = ({ doc, etiqueta }) => {
  const [url, setUrl] = useState(null);
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    const direccion = getDocumentUrl(doc, apiHost);
    setUrl(direccion);
    return () => { if (direccion.startsWith('blob:')) URL.revokeObjectURL(direccion); };
  }, [doc]);

  if (!url) return null;
  if (url === '#' || fallo) {
    return <p role="alert" className="m-auto max-w-[45ch] p-6 text-center text-sm text-fg-muted">No se pudo abrir el archivo. Puede que ya no esté en el servidor.</p>;
  }
  if (esImagen(nombreArchivo(doc) || doc.serverPath)) {
    return <img src={url} alt={etiqueta} onError={() => setFallo(true)} className="m-auto max-h-full max-w-full object-contain" />;
  }
  return <iframe src={url} title={etiqueta} className="size-full border-0" />;
};

export const VisorDocumentos = ({ documentos, abiertoId, onCambiar, onCerrar, onReemplazar }) => {
  const indice = documentos.findIndex((d) => d.id === abiertoId);
  if (indice < 0) return null;

  const { id, etiqueta, doc, soloVer } = documentos[indice];
  const detalle = [nombreArchivo(doc), vigenciaDocumento(doc.vencimiento)].filter(Boolean).join(' · ');
  const mover = (paso) => onCambiar(documentos[indice + paso].id);

  return (
    <Dialog open onClose={onCerrar} maxWidth="lg" fullWidth PaperProps={{ sx: { height: '100%' } }} aria-label={`Documento ${etiqueta}`}>
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line px-4 py-3">
        <div className="min-w-0 flex-1 basis-48">
          <h2 className="text-base font-semibold text-fg">{etiqueta}</h2>
          {detalle && <p className="truncate text-xs text-fg-muted" title={detalle}>{detalle}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {documentos.length > 1 && (
            <div className="flex items-center gap-1">
              <Button size="icono-sm" variant="discreto" aria-label="Documento anterior" disabled={indice === 0} onClick={() => mover(-1)}><CaretLeftIcon /></Button>
              <span role="status" className="min-w-12 text-center text-xs text-fg-muted tabular-nums">{indice + 1} de {documentos.length}</span>
              <Button size="icono-sm" variant="discreto" aria-label="Documento siguiente" disabled={indice === documentos.length - 1} onClick={() => mover(1)}><CaretRightIcon /></Button>
            </div>
          )}
          {!doc.file && doc.serverPath && (
            <Button asChild size="sm" variant="contorno">
              <a href={getDocumentUrl(doc, apiHost)} target="_blank" rel="noopener noreferrer"><ArrowSquareOutIcon />Abrir aparte</a>
            </Button>
          )}
          {onReemplazar && !soloVer && (
            <Button size="sm" variant="contorno" onClick={() => onReemplazar(id)}><UploadSimpleIcon />Reemplazar</Button>
          )}
          <Button size="icono-sm" variant="discreto" aria-label="Cerrar" onClick={onCerrar}><XIcon /></Button>
        </div>
      </header>
      <div className="flex min-h-0 flex-1 bg-surface-3">
        <Contenido key={id} doc={doc} etiqueta={etiqueta} />
      </div>
    </Dialog>
  );
};
