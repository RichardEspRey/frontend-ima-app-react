import { useState } from 'react';
import { XIcon } from '@phosphor-icons/react/dist/csr/X';
import { CampoFecha, aFecha, aTextoFecha } from './CampoFecha';
import { Boton } from './controles/boton';
import { Dialog } from './piezas';
import { AvisoArchivo, SelectorArchivo } from './SelectorArchivo';
import { useElegirArchivo } from './useElegirArchivo';

/**
 * Ventana para subir o reemplazar un documento. Se reinicia solo al abrirse: si la
 * pantalla se vuelve a pintar mientras está abierta, el archivo elegido se conserva.
 *
 * @param {object} props Propiedades del modal.
 * @param {boolean} props.isOpen Si el modal se muestra.
 * @param {() => void} props.onClose Cierra el modal.
 * @param {(datos: { file: File, fileName: string, hasNewFile: true, vencimiento?: string }) => void} props.onSave Recibe el archivo elegido.
 * @param {string} [props.title] Nombre del documento; sin él, el título es la acción.
 * @param {{ fileName?: string, url?: string, vencimiento?: string } | null} [props.valorActual] Documento ya guardado.
 * @param {boolean} [props.mostrarFechaVencimiento] Si pide fecha de vencimiento.
 * @param {string} [props.accept] Tipos de archivo admitidos, como en el atributo `accept`.
 * @returns {import("react").ReactElement | null} El modal, o nada si está cerrado.
 */
const ModalArchivo = ({ isOpen, onClose, onSave, title, valorActual, mostrarFechaVencimiento = true, accept = 'application/pdf' }) => {
  const [archivo, setArchivo] = useState(null);
  const [vencimiento, setVencimiento] = useState(null);
  const [urlActual, setUrlActual] = useState(null);
  const [estabaAbierto, setEstabaAbierto] = useState(false);
  const { arrastrando, aviso, setAviso, elegir, alArrastrar } = useElegirArchivo({ accept, onArchivo: setArchivo });

  if (isOpen !== estabaAbierto) {
    setEstabaAbierto(isOpen);
    if (isOpen) {
      setArchivo(null);
      setAviso('');
      setUrlActual(valorActual?.url || null);
      setVencimiento(aFecha(aTextoFecha(valorActual?.vencimiento)) ?? new Date());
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
    if (mostrarFechaVencimiento && !vencimiento) {
      setAviso('Selecciona la fecha de vencimiento.');
      return;
    }
    onSave({ file: archivo, fileName: archivo.name, hasNewFile: true, ...(mostrarFechaVencimiento ? { vencimiento: aTextoFecha(vencimiento) } : {}) });
    onClose();
  };

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth PaperProps={alArrastrar} aria-label={title ? `${accion}: ${title}` : accion}>
      <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold text-fg">{title || accion}</h2>
          {title && <p className="text-xs text-fg-muted">{accion}</p>}
        </div>
        <Boton size="icono-sm" variant="discreto" aria-label="Cerrar" onClick={onClose}><XIcon /></Boton>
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
            <CampoFecha label="Fecha de vencimiento" value={vencimiento} onChange={setVencimiento} />
          )}
        </SelectorArchivo>
      </div>

      <footer className="flex justify-end gap-2 border-t border-line px-5 py-3.5">
        <Boton variant="contorno" onClick={onClose}>Cancelar</Boton>
        <Boton onClick={guardar}>{hayActual ? 'Reemplazar' : 'Subir'}</Boton>
      </footer>
    </Dialog>
  );
};

export default ModalArchivo;
