import { TrashIcon } from '@phosphor-icons/react/dist/csr/Trash';
import { XIcon } from '@phosphor-icons/react/dist/csr/X';
import { Dialog, TextField } from '@/components/ui/piezas';
import { Button } from '@/components/ui/button';
import { AvisoArchivo, SelectorArchivo } from '../documentos/SelectorArchivo';
import { useElegirArchivo } from '../documentos/useElegirArchivo';
import { fechaISOLocal } from '../../utils/fechas';
import { TIPOS_DOCUMENTO_VIAJE } from '../../utils/tripFormConstants';

const apiHost = import.meta.env.VITE_API_HOST;

const Ventana = ({ onClose, editItem, editData, setEditData, onSave, onDelete, guardando }) => {
  const cambiar = (campos) => setEditData((previo) => ({ ...previo, ...campos }));
  const { arrastrando, aviso, setAviso, elegir, alArrastrar } = useElegirArchivo({
    accept: TIPOS_DOCUMENTO_VIAJE,
    onArchivo: (file) => cambiar({ file }),
  });

  const esArchivo = editItem.tipo === 'file';
  const { currentUrl, fecha_vencimiento: fecha } = editData;
  const actual = currentUrl ? { fileName: currentUrl.split('/').pop(), url: `${apiHost}/${currentUrl}` } : null;

  const guardar = () => {
    if (editItem.tiene_vencimiento == 1 && fecha && fecha.getFullYear() < 2000) {
      setAviso('Revisa la fecha de vencimiento: escribe el día, el mes y el año completo.');
      return;
    }
    onSave();
  };

  const campoFecha = editItem.tiene_vencimiento == 1 && (
    <TextField
      fullWidth size="small" type="date" label="Fecha de vencimiento" InputLabelProps={{ shrink: true }}
      value={fecha ? fechaISOLocal(fecha) : ''}
      onChange={(e) => cambiar({ fecha_vencimiento: e.target.value ? new Date(`${e.target.value}T00:00:00`) : null })}
    />
  );

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth PaperProps={esArchivo ? alArrastrar : undefined} aria-label={editItem.label}>
      <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold text-fg">{editItem.label}</h2>
          <p className="text-xs text-fg-muted">{esArchivo ? (actual ? 'Reemplazar archivo' : 'Subir archivo') : 'Editar valor'}</p>
        </div>
        <Button size="icono-sm" variant="discreto" aria-label="Cerrar" onClick={onClose}><XIcon /></Button>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
        {esArchivo ? (
          <SelectorArchivo
            archivo={editData.file}
            actual={actual}
            accept={TIPOS_DOCUMENTO_VIAJE}
            arrastrando={arrastrando}
            onElegir={elegir}
            onQuitar={() => cambiar({ file: null })}
          >
            {aviso && <AvisoArchivo>{aviso}</AvisoArchivo>}
            {campoFecha}
          </SelectorArchivo>
        ) : (
          <>
            <TextField fullWidth size="small" label="Valor" placeholder="Escribe el valor" value={editData.valor_texto} onChange={(e) => cambiar({ valor_texto: e.target.value })} />
            {aviso && <AvisoArchivo>{aviso}</AvisoArchivo>}
            {campoFecha}
          </>
        )}
      </div>

      <footer className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-3.5">
        <Button variant="peligro" className="mr-auto" onClick={onDelete} disabled={guardando}><TrashIcon />Quitar del panel</Button>
        <Button variant="contorno" onClick={onClose}>Cancelar</Button>
        <Button onClick={guardar} cargando={guardando}>Guardar</Button>
      </footer>
    </Dialog>
  );
};

const EditValueModal = ({ open, editItem, guardando = false, ...props }) => (
  open && editItem ? <Ventana key={editItem.key_name} editItem={editItem} guardando={guardando} {...props} /> : null
);

export default EditValueModal;
