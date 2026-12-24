import { TrashIcon } from '@phosphor-icons/react/dist/csr/Trash';
import { XIcon } from '@phosphor-icons/react/dist/csr/X';
import { API_BASE } from '../../../shared/config/env';
import { CampoFecha } from '../../../shared/ui';
import { Boton } from '../../../shared/ui/controles/boton';
import { Dialog, TextField } from '../../../shared/ui/piezas';
import { AvisoArchivo, SelectorArchivo } from '../../../shared/ui/SelectorArchivo';
import { useElegirArchivo } from '../../../shared/ui/useElegirArchivo';

const TIPOS = 'application/pdf,image/jpeg,image/png';

const Ventana = ({ onClose, editItem, editData, setEditData, onSave, onDelete, guardando }) => {
  const cambiar = (campos) => setEditData((previo) => ({ ...previo, ...campos }));
  const { arrastrando, aviso, elegir, alArrastrar } = useElegirArchivo({
    accept: TIPOS,
    onArchivo: (file) => cambiar({ file }),
  });

  const esArchivo = editItem.tipo === 'file';
  const { currentUrl, fecha_vencimiento: fecha } = editData;
  const actual = currentUrl ? { fileName: currentUrl.split('/').pop(), url: `${API_BASE}/${currentUrl}` } : null;

  const campoFecha = editItem.tiene_vencimiento == 1 && (
    <CampoFecha label="Fecha de vencimiento" value={fecha} onChange={(d) => cambiar({ fecha_vencimiento: d })} />
  );

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth PaperProps={esArchivo ? alArrastrar : undefined} aria-label={editItem.label}>
      <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold text-fg">{editItem.label}</h2>
          <p className="text-xs text-fg-muted">{esArchivo ? (actual ? 'Reemplazar archivo' : 'Subir archivo') : 'Editar valor'}</p>
        </div>
        <Boton size="icono-sm" variant="discreto" aria-label="Cerrar" onClick={onClose}><XIcon /></Boton>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
        {esArchivo ? (
          <SelectorArchivo
            archivo={editData.file}
            actual={actual}
            accept={TIPOS}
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
            {campoFecha}
          </>
        )}
      </div>

      <footer className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-3.5">
        <Boton variant="peligro" className="mr-auto" onClick={onDelete} disabled={guardando}><TrashIcon />Quitar del panel</Boton>
        <Boton variant="contorno" onClick={onClose}>Cancelar</Boton>
        <Boton onClick={onSave} cargando={guardando}>Guardar</Boton>
      </footer>
    </Dialog>
  );
};

/**
 * Edición del valor de un documento del expediente.
 *
 * @param {object} props Propiedades del componente.
 * @param {boolean} props.open Si el modal se muestra.
 * @param {Function} props.onClose Cierra el modal.
 * @param {object} [props.editItem] El requisito que se está editando.
 * @param {object} props.editData Los valores en el formulario.
 * @param {Function} props.setEditData Recibe los valores con el cambio aplicado.
 * @param {Function} props.onSave Guarda el valor.
 * @param {boolean} [props.guardando] Si el guardado está en curso.
 * @param {Function} props.onDelete Borra el documento.
 * @returns {object} El modal renderizado.
 */
const EditValueModal = ({ open, editItem, guardando = false, ...props }) => (
  open && editItem ? <Ventana key={editItem.key_name} editItem={editItem} guardando={guardando} {...props} /> : null
);

export default EditValueModal;
