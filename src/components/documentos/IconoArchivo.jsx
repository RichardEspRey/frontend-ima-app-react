import { FileIcon } from '@phosphor-icons/react/dist/csr/File';
import { FilePdfIcon } from '@phosphor-icons/react/dist/csr/FilePdf';
import { ImageIcon } from '@phosphor-icons/react/dist/csr/Image';
import { nombreArchivo, tieneArchivo } from '../../utils/documentosViaje';
import { esImagen } from '../../utils/tripFormConstants';

export const IconoArchivo = ({ doc, className }) => {
  if (!tieneArchivo(doc)) return <FileIcon className={className} />;
  const nombre = nombreArchivo(doc) || doc.serverPath;
  if (esImagen(nombre)) return <ImageIcon className={className} />;
  return /\.pdf$/i.test(nombre) ? <FilePdfIcon className={className} /> : <FileIcon className={className} />;
};
