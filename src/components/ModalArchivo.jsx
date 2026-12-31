import { useState } from 'react';
import { isValid, parseISO } from 'date-fns';
import { XIcon } from '@phosphor-icons/react/dist/csr/X';
import { Dialog, TextField } from '@/components/ui/piezas';
import { Button } from '@/components/ui/button';
import { fechaISOLocal } from '../utils/fechas';
import { AvisoArchivo, SelectorArchivo } from './documentos/SelectorArchivo';
import { useElegirArchivo } from './documentos/useElegirArchivo';

const fechaInicial = (valor) => {
  const fecha = valor instanceof Date ? valor : parseISO(String(valor ?? ''));
  return fechaISOLocal(isValid(fecha) ? fecha : new Date());
};

const ModalArchivo = ({ isOpen, onClose, onSave, title, valorActual, mostrarFechaVencimiento = true, accept = 'application/pdf' }) => {
  const [archivo, setArchivo] = useState(null);
  const [vencimiento, setVencimiento] = useState('');
  const [urlActual, setUrlActual] = useState(null);
  const [estabaAbierto, setEstabaAbierto] = useState(false);
  const { arrastrando, aviso, setAviso, elegir, alArrastrar } = useElegirArchivo({ accept, onArchivo: setArchivo });

  if (isOpen !== estabaAbierto) {
    setEstabaAbierto(isOpen);
    if (isOpen) {
      setArchivo(null);
      setAviso('');
      setUrlActual(valorActual?.url || null);
      setVencimiento(fechaInicial(valorActual?.vencimiento));
    }
  }

  if (!isOpen) return null;

  const hayActual = Boolean(valorActual?.fileName);
  const accion = hayActual ? 'Reemplazar archivo' : 'Subir archivo';

  const guardar = () => {
    if (!archivo) {
      setAviso(hayActual ? 'Para reemplazar el documento, selecciona o arrastra el archivo nuevo.' : 'Selecciona o arrastra el archivo que quieres subir.');
      return;
    }
    if (mostrarFechaVencimiento && !/^20\d\d-/.test(vencimiento)) {
      setAviso('Revisa la fecha de vencimiento: escribe el día, el mes y el año completo.');
      return;
    }
    onSave({ file: archivo, fileName: archivo.name, hasNewFile: true, ...(mostrarFechaVencimiento ? { vencimiento } : {}) });
    onClose();
  };

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth PaperProps={alArrastrar} aria-label={title ? `${accion}: ${title}` : accion}>
      <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold text-fg">{title || accion}</h2>
          {title && <p className="text-xs text-fg-muted">{accion}</p>}
        </div>
        <Button size="icono-sm" variant="discreto" aria-label="Cerrar" onClick={onClose}><XIcon /></Button>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
        <SelectorArchivo
          archivo={archivo}
          actual={hayActual || urlActual ? { fileName: valorActual?.fileName, url: urlActual } : null}
          accept={accept}
          arrastrando={arrastrando}
          onElegir={elegir}
          onQuitar={() => setArchivo(null)}
        >
          {aviso && <AvisoArchivo>{aviso}</AvisoArchivo>}
          {mostrarFechaVencimiento && (
            <TextField fullWidth size="small" type="date" label="Fecha de vencimiento" InputLabelProps={{ shrink: true }} value={vencimiento} onChange={(e) => setVencimiento(e.target.value)} />
          )}
        </SelectorArchivo>
      </div>

      <footer className="flex justify-end gap-2 border-t border-line px-5 py-3.5">
        <Button variant="contorno" onClick={onClose}>Cancelar</Button>
        <Button onClick={guardar}>{hayActual ? 'Reemplazar' : 'Subir'}</Button>
      </footer>
    </Dialog>
  );
};

export default ModalArchivo;
