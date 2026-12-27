import { useRef } from 'react';
import { cn } from '@/lib/utils';
import { useRevelar } from './animar';
import { useDesborde } from './useDesborde';

export const Tabla = ({ className, pie, fijarUltima = false, children, ...props }) => {
  const caja = useDesborde();
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-1">
      <div ref={caja} className={cn('overflow-x-auto', fijarUltima && 'ultima-fija')}>
        <table data-slot="table" className={cn('w-full text-sm text-fg-2', className)} {...props}>{children}</table>
      </div>
      {pie && <div className="border-t border-line bg-surface">{pie}</div>}
    </div>
  );
};

export const Encabezado = ({ children }) => <thead className="bg-surface-2"><tr>{children}</tr></thead>;

export const Th = ({ className, ...props }) => (
  <th data-slot="th" scope="col" className={cn('h-9 border-b border-line px-2 text-left 2xl:px-3 text-xs font-semibold whitespace-nowrap text-fg-subtle', className)} {...props} />
);

export const Tr = ({ className, ...props }) => (
  <tr className={cn('transition-colors duration-100 hover:bg-surface-2 data-[activa=true]:bg-accion-suave [&:last-child>td]:border-b-0', className)} {...props} />
);

export const Td = ({ className, ...props }) => (
  <td data-slot="td" className={cn('h-12 border-b border-line px-2 py-1.5 2xl:px-3 align-middle', className)} {...props} />
);

const ANCHOS = ['w-24', 'w-36', 'w-12', 'w-16', 'w-20', 'w-24', 'w-28', 'w-16'];

export const FilasCargando = ({ columnas, filas = 8 }) => {
  const primera = useRef(null);
  useRevelar(primera);
  return Array.from({ length: filas }, (_, f) => (
    <tr key={f} ref={f === 0 ? primera : undefined} aria-hidden="true" className="latido">
      {Array.from({ length: columnas }, (_, c) => (
        <Td key={c}>
          <div className={cn('h-3 rounded bg-surface-4', c === 0 ? 'w-4' : ANCHOS[(f + c) % ANCHOS.length])} />
        </Td>
      ))}
    </tr>
  ));
};

export const FilaVacia = ({ columnas, icono: Icono, titulo, texto, accion }) => (
  <tr>
    <td colSpan={columnas} className="px-6 py-14">
      <div className="mx-auto flex max-w-sm flex-col items-center gap-1 text-center">
        {Icono && <Icono className="mb-2 size-7 text-fg-faint" />}
        <p className="text-base font-semibold text-fg">{titulo}</p>
        {texto && <p className="text-sm text-fg-muted">{texto}</p>}
        {accion && <div className="mt-3">{accion}</div>}
      </div>
    </td>
  </tr>
);
