import { useEffect, useRef, useState } from 'react';
import { CheckCircleIcon } from '@phosphor-icons/react/dist/csr/CheckCircle';
import { CloudArrowUpIcon } from '@phosphor-icons/react/dist/csr/CloudArrowUp';
import { FileImageIcon } from '@phosphor-icons/react/dist/csr/FileImage';
import { FilePdfIcon } from '@phosphor-icons/react/dist/csr/FilePdf';
import { WarningCircleIcon } from '@phosphor-icons/react/dist/csr/WarningCircle';
import { XIcon } from '@phosphor-icons/react/dist/csr/X';
import { GRUPOS_ARCHIVO, TIPOS_PERMITIDOS, pesoLegible, validarArchivo } from '../security';
import { esImagen } from '../lib/archivos';
import { cn } from './clases';
import { CampoFecha, aFecha, aTextoFecha } from './CampoFecha';
import { Boton } from './controles/boton';
import { Dialog } from './piezas';

const grupoDe = (accept) => {
  if (accept.includes('pdf') && !accept.includes('image')) return GRUPOS_ARCHIVO.SOLO_PDF;
  if (accept.includes('image') && !accept.includes('pdf')) return GRUPOS_ARCHIVO.IMAGEN;
  return GRUPOS_ARCHIVO.DOCUMENTO;
};

const nombresDe = (grupo) => new Intl.ListFormat('es', { type: 'disjunction' }).format(grupo.map((tipo) => TIPOS_PERMITIDOS[tipo].etiqueta));

const Archivo = ({ nombre, detalle, imagen, nuevo, onQuitar }) => {
  const Icono = imagen ? FileImageIcon : FilePdfIcon;
  return (
    <div className="flex items-center gap-3 rounded-lg border border-line bg-surface-2 px-3 py-2.5">
      <Icono className={cn('size-7 shrink-0', nuevo ? 'text-marca-texto' : 'text-fg-subtle')} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-fg" title={nombre}>{nombre}</p>
        <p className="flex items-center gap-1 text-xs text-fg-muted">
          {nuevo && <CheckCircleIcon weight="fill" className="size-3.5 text-(--green-700)" />}
          {detalle}
        </p>
      </div>
      {onQuitar && <Boton size="icono-sm" variant="discreto" aria-label="Quitar el archivo elegido" onClick={onQuitar}><XIcon /></Boton>}
    </div>
  );
};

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
  const [arrastrando, setArrastrando] = useState(false);
  const [aviso, setAviso] = useState('');
  const [urlActual, setUrlActual] = useState(null);
  const [urlNueva, setUrlNueva] = useState(null);
  const [estabaAbierto, setEstabaAbierto] = useState(false);
  const entrada = useRef(null);

  if (isOpen !== estabaAbierto) {
    setEstabaAbierto(isOpen);
    if (isOpen) {
      setArchivo(null);
      setAviso('');
      setArrastrando(false);
      setUrlActual(valorActual?.url || null);
      setVencimiento(aFecha(aTextoFecha(valorActual?.vencimiento)) ?? new Date());
    }
  }

  useEffect(() => {
    if (!archivo) { setUrlNueva(null); return undefined; }
    const url = URL.createObjectURL(archivo);
    setUrlNueva(url);
    return () => URL.revokeObjectURL(url);
  }, [archivo]);

  if (!isOpen) return null;

  const grupo = grupoDe(accept);
  const hayActual = Boolean(valorActual?.fileName);
  const accion = hayActual ? 'Reemplazar archivo' : 'Subir archivo';
  const vistaPrevia = archivo ? urlNueva : urlActual;
  const comoImagen = archivo ? archivo.type.startsWith('image/') : esImagen(valorActual?.fileName || urlActual);

  const elegir = async (elegido) => {
    if (!elegido) return;
    const resultado = await validarArchivo(elegido, { grupo });
    if (!resultado.valido) {
      setAviso(`${elegido.name}: ${resultado.motivo}`);
      return;
    }
    setArchivo(elegido);
    setAviso('');
  };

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

  const alArrastrar = {
    onDragOver: (e) => { e.preventDefault(); setArrastrando(true); },
    onDragLeave: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setArrastrando(false); },
    onDrop: (e) => { e.preventDefault(); setArrastrando(false); elegir(e.dataTransfer.files[0]); },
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
        {archivo && (
          <Archivo nuevo nombre={archivo.name} detalle={`Listo para guardar · ${pesoLegible(archivo.size)}`} imagen={comoImagen} onQuitar={() => setArchivo(null)} />
        )}
        {!archivo && hayActual && <Archivo nombre={valorActual.fileName} detalle="Archivo actual" imagen={comoImagen} />}

        <button
          type="button"
          onClick={() => entrada.current.click()}
          className={cn(
            'flex w-full shrink-0 cursor-pointer items-center justify-center rounded-lg border border-dashed px-4 text-sm transition-[background-color,border-color] duration-150',
            'focus-visible:border-marca-texto focus-visible:ring-[3px] focus-visible:ring-anillo',
            archivo || hayActual ? 'gap-2.5 py-3' : 'flex-col gap-1 py-10',
            arrastrando ? 'border-marca-texto bg-accion-suave' : 'border-line-strong bg-surface-2 hover:border-marca-texto hover:bg-surface-3'
          )}
        >
          <CloudArrowUpIcon className={cn('shrink-0 text-marca-texto', archivo || hayActual ? 'size-5' : 'mb-1 size-9')} />
          <span className="font-semibold text-fg">
            {arrastrando ? 'Suelta el archivo aquí' : archivo ? 'Elegir otro archivo' : hayActual ? 'Arrastra o elige el archivo nuevo' : 'Arrastra el archivo o haz clic para elegirlo'}
          </span>
          <span className="text-xs text-fg-muted">Archivos {nombresDe(grupo)}</span>
        </button>
        <input ref={entrada} type="file" hidden accept={accept} onChange={(e) => { elegir(e.target.files[0]); e.target.value = ''; }} />

        {aviso && (
          <p role="alert" className="flex items-start gap-2 rounded-lg border border-(--red-200) bg-(--red-50) px-3 py-2.5 text-sm text-(--red-700)">
            <WarningCircleIcon weight="fill" className="mt-0.5 size-4 shrink-0" />{aviso}
          </p>
        )}

        {mostrarFechaVencimiento && (
          <CampoFecha label="Fecha de vencimiento" value={vencimiento} onChange={setVencimiento} />
        )}

        {vistaPrevia && (
          <div className="flex h-[min(400px,42vh)] shrink-0 overflow-hidden rounded-lg border border-line bg-surface-3">
            {comoImagen
              ? <img src={vistaPrevia} alt="Vista previa" className="m-auto max-h-full max-w-full object-contain" />
              : <iframe src={vistaPrevia} title="Vista previa" className={cn('size-full border-0', arrastrando && 'pointer-events-none')} />}
          </div>
        )}
      </div>

      <footer className="flex justify-end gap-2 border-t border-line px-5 py-3.5">
        <Boton variant="contorno" onClick={onClose}>Cancelar</Boton>
        <Boton onClick={guardar}>{hayActual ? 'Reemplazar' : 'Subir'}</Boton>
      </footer>
    </Dialog>
  );
};

export default ModalArchivo;
