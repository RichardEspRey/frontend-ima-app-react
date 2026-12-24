import { useEffect, useRef, useState } from 'react';
import { ArrowSquareOutIcon } from '@phosphor-icons/react/dist/csr/ArrowSquareOut';
import { CheckCircleIcon } from '@phosphor-icons/react/dist/csr/CheckCircle';
import { CloudArrowUpIcon } from '@phosphor-icons/react/dist/csr/CloudArrowUp';
import { FileImageIcon } from '@phosphor-icons/react/dist/csr/FileImage';
import { FilePdfIcon } from '@phosphor-icons/react/dist/csr/FilePdf';
import { WarningCircleIcon } from '@phosphor-icons/react/dist/csr/WarningCircle';
import { XIcon } from '@phosphor-icons/react/dist/csr/X';
import { esImagen } from '../lib/archivos';
import { esUrlSegura, pesoLegible } from '../security';
import { cn } from './clases';
import { Boton } from './controles/boton';
import { tiposLegibles } from './useElegirArchivo';

const Archivo = ({ nombre, detalle, imagen, nuevo, children }) => {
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
      {children}
    </div>
  );
};

const VistaPrevia = ({ url, comoImagen, arrastrando }) => {
  const [fallo, setFallo] = useState(false);
  return (
    <div className={cn('flex shrink-0 overflow-hidden rounded-lg border border-line bg-surface-3', !fallo && 'h-[min(400px,42vh)]')}>
      {fallo && <p className="m-auto p-5 text-center text-sm text-fg-muted">No se pudo mostrar la vista previa.</p>}
      {!fallo && comoImagen && <img src={url} alt="Vista previa" onError={() => setFallo(true)} className="m-auto max-h-full max-w-full object-contain" />}
      {!fallo && !comoImagen && <iframe src={url} title="Vista previa" className={cn('size-full border-0', arrastrando && 'pointer-events-none')} />}
    </div>
  );
};

/**
 * Lo que falta o lo que está mal del archivo, dentro de la ventana.
 *
 * @param {object} props Propiedades del componente.
 * @param {React.ReactNode} props.children El texto.
 * @returns {object} El aviso.
 */
export const AvisoArchivo = ({ children }) => (
  <p role="alert" className="flex items-start gap-2 rounded-lg border border-(--red-200) bg-(--red-50) px-3 py-2.5 text-sm text-(--red-700)">
    <WarningCircleIcon weight="fill" className="mt-0.5 size-4 shrink-0" />{children}
  </p>
);

/**
 * El archivo elegido o el actual, la zona para elegir otro y la vista previa.
 *
 * @param {object} props Propiedades del componente.
 * @param {(File|null)} props.archivo El que se acaba de elegir.
 * @param {({fileName: string, url: string}|null)} props.actual El que ya está guardado.
 * @param {string} props.accept Los tipos admitidos, como en el atributo `accept`.
 * @param {boolean} props.arrastrando Si hay un archivo encima de la ventana.
 * @param {Function} props.onElegir Recibe el archivo elegido.
 * @param {Function} props.onQuitar Descarta el archivo elegido.
 * @param {React.ReactNode} [props.children] Va entre la zona y la vista previa.
 * @returns {object} El selector.
 */
export const SelectorArchivo = ({ archivo, actual, accept, arrastrando, onElegir, onQuitar, children }) => {
  const [urlNueva, setUrlNueva] = useState(null);
  const entrada = useRef(null);

  useEffect(() => {
    if (!archivo) { setUrlNueva(null); return undefined; }
    const url = URL.createObjectURL(archivo);
    setUrlNueva(url);
    return () => URL.revokeObjectURL(url);
  }, [archivo]);

  const urlActual = esUrlSegura(actual?.url) || String(actual?.url ?? '').startsWith('blob:') ? actual.url : null;
  const vistaPrevia = archivo ? urlNueva : urlActual;
  const comoImagen = archivo ? archivo.type.startsWith('image/') : esImagen(actual?.fileName || actual?.url);
  const compacto = Boolean(archivo || actual?.fileName);

  return (
    <>
      {archivo && (
        <Archivo nuevo nombre={archivo.name} detalle={`Listo para guardar · ${pesoLegible(archivo.size)}`} imagen={comoImagen}>
          <Boton size="icono-sm" variant="discreto" aria-label="Quitar el archivo elegido" onClick={onQuitar}><XIcon /></Boton>
        </Archivo>
      )}
      {!archivo && actual?.fileName && (
        <Archivo nombre={actual.fileName} detalle="Archivo actual" imagen={comoImagen}>
          {/^https?:/.test(urlActual ?? '') && (
            <Boton asChild size="sm" variant="contorno">
              <a href={urlActual} target="_blank" rel="noopener noreferrer"><ArrowSquareOutIcon />Abrir</a>
            </Boton>
          )}
        </Archivo>
      )}

      <button
        type="button"
        onClick={() => entrada.current.click()}
        className={cn(
          'flex w-full shrink-0 cursor-pointer items-center justify-center rounded-lg border border-dashed px-4 text-sm transition-[background-color,border-color] duration-150',
          'focus-visible:border-marca-texto focus-visible:ring-[3px] focus-visible:ring-anillo',
          compacto ? 'gap-2.5 py-3' : 'flex-col gap-1 py-10',
          arrastrando ? 'border-marca-texto bg-accion-suave' : 'border-line-strong bg-surface-2 hover:border-marca-texto hover:bg-surface-3'
        )}
      >
        <CloudArrowUpIcon className={cn('shrink-0 text-marca-texto', compacto ? 'size-5' : 'mb-1 size-9')} />
        <span className="font-semibold text-fg">
          {arrastrando ? 'Suelta el archivo aquí' : archivo ? 'Elegir otro archivo' : compacto ? 'Arrastra o elige el archivo nuevo' : 'Arrastra el archivo o haz clic para elegirlo'}
        </span>
        <span className="text-xs text-fg-muted">Archivos {tiposLegibles(accept)}</span>
      </button>
      <input ref={entrada} type="file" hidden accept={accept} onChange={(e) => { onElegir(e.target.files[0]); e.target.value = ''; }} />

      {children}

      {vistaPrevia && <VistaPrevia key={vistaPrevia} url={vistaPrevia} comoImagen={comoImagen} arrastrando={arrastrando} />}
    </>
  );
};
