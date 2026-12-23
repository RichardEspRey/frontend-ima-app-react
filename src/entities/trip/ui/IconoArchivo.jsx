import { FileIcon } from '@phosphor-icons/react/dist/csr/File';
import { FilePdfIcon } from '@phosphor-icons/react/dist/csr/FilePdf';
import { ImageIcon } from '@phosphor-icons/react/dist/csr/Image';
import { nombreArchivo, tieneArchivo } from '../model/documentos';
import { esImagen } from '../../../shared/lib/archivos';

/**
 * El icono de un documento según su archivo: PDF, imagen u otro.
 *
 * @param {object} props Propiedades del componente.
 * @param {(object|null)} props.doc El documento.
 * @param {string} [props.className] Clases del icono.
 * @returns {object} El icono.
 */
export const IconoArchivo = ({ doc, className }) => {
  if (!tieneArchivo(doc)) return <FileIcon className={className} />;
  const nombre = nombreArchivo(doc) || doc.serverPath;
  if (esImagen(nombre)) return <ImageIcon className={className} />;
  return /\.pdf$/i.test(nombre) ? <FilePdfIcon className={className} /> : <FileIcon className={className} />;
};
