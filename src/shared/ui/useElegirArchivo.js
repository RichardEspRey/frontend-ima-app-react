import { useState } from 'react';
import { GRUPOS_ARCHIVO, TIPOS_PERMITIDOS, validarArchivo } from '../security';

const grupoDe = (accept) => {
  if (accept.includes('pdf') && !accept.includes('image')) return GRUPOS_ARCHIVO.SOLO_PDF;
  if (accept.includes('image') && !accept.includes('pdf')) return GRUPOS_ARCHIVO.IMAGEN;
  return GRUPOS_ARCHIVO.DOCUMENTO;
};

/**
 * Los tipos que admite un campo, escritos para leerse: «PDF, JPG o PNG».
 *
 * @param {string} accept Los tipos, como en el atributo `accept`.
 * @returns {string} Los nombres.
 */
export const tiposLegibles = (accept) =>
  new Intl.ListFormat('es', { type: 'disjunction' }).format(grupoDe(accept).map((tipo) => TIPOS_PERMITIDOS[tipo].etiqueta));

/**
 * Elegir o soltar un archivo en una ventana, revisando que sea de los admitidos.
 *
 * @param {object} opciones Ajustes.
 * @param {string} opciones.accept Los tipos admitidos, como en el atributo `accept`.
 * @param {Function} opciones.onArchivo Recibe el archivo cuando pasa la revisión.
 * @returns {{arrastrando: boolean, aviso: string, setAviso: Function, elegir: Function, alArrastrar: object}} El estado y los eventos para la hoja de la ventana.
 */
export const useElegirArchivo = ({ accept, onArchivo }) => {
  const [arrastrando, setArrastrando] = useState(false);
  const [aviso, setAviso] = useState('');

  const elegir = async (elegido) => {
    if (!elegido) return;
    const resultado = await validarArchivo(elegido, { grupo: grupoDe(accept) });
    if (!resultado.valido) {
      setAviso(`${elegido.name}: ${resultado.motivo}`);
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
