import { clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

const twMerge = extendTailwindMerge({
  extend: { classGroups: { 'font-size': [{ text: ['2xs', 'xs', 'sm', 'base', 'lg', 'xl', '2xl'] }] } },
});

/**
 * Une clases y resuelve las de Tailwind que chocan.
 *
 * @param {...*} clases Clases, objetos o arreglos.
 * @returns {string} Las clases unidas.
 */
export const cn = (...clases) => twMerge(clsx(clases));
