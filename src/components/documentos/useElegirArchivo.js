import { useState } from 'react';
import { archivoPermitido, tiposLegibles } from '../../utils/archivos';

export const useElegirArchivo = ({ accept, onArchivo }) => {
  const [arrastrando, setArrastrando] = useState(false);
  const [aviso, setAviso] = useState('');

  const elegir = (elegido) => {
    if (!elegido) return;
    if (!archivoPermitido(elegido, accept)) {
      setAviso(`«${elegido.name}» no se puede subir aquí. Solo se aceptan archivos ${tiposLegibles(accept)}.`);
      return;
    }
    onArchivo(elegido);
    setAviso('');
  };

  const alArrastrar = {
    onDragOver: (e) => { e.preventDefault(); setArrastrando(true); },
    onDragLeave: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setArrastrando(false); },
    onDrop: (e) => { e.preventDefault(); setArrastrando(false); elegir(e.dataTransfer.files[0]); },
  };

  return { arrastrando, aviso, setAviso, elegir, alArrastrar };
};
