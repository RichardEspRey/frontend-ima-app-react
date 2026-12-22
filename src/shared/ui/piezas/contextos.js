import { createContext } from 'react';

/**
 * Lo que ToggleButtonGroup comparte con sus botones.
 *
 * @readonly
 */
export const GrupoBotones = createContext(null);
/**
 * Lo que Select comparte con sus opciones.
 *
 * @readonly
 */
export const ListaOpciones = createContext(null);
/**
 * El tamaño de la tabla, para sus celdas.
 *
 * @readonly
 */
export const TablaContexto = createContext({ size: 'medium', stickyHeader: false });
/**
 * En qué parte de la tabla está una celda.
 *
 * @readonly
 */
export const SeccionTabla = createContext('cuerpo');
/**
 * Lo que Accordion comparte con sus partes.
 *
 * @readonly
 */
export const PanelPlegable = createContext(null);
/**
 * Lo que FormControl comparte con su etiqueta y su control.
 *
 * @readonly
 */
export const CampoContexto = createContext(null);
