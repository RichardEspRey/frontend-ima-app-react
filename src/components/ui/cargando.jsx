import { useRef } from 'react';
import { cn } from '@/lib/utils';
import { useRevelar } from './animar';
import { TableCell, TableRow } from './piezas';

export const Barra = ({ className }) => (
  <span aria-hidden="true" className={cn('block h-3 rounded bg-surface-4', className)} />
);

const ANCHOS = ['w-3/5', 'w-4/5', 'w-2/5', 'w-1/2', 'w-3/4'];

export const FilasCargando = ({ columnas, filas = 8 }) => {
  const primera = useRef(null);
  useRevelar(primera);
  return Array.from({ length: filas }, (_, f) => (
    <TableRow key={f} ref={f === 0 ? primera : undefined} className="latido">
      {Array.from({ length: columnas }, (_, c) => (
        <TableCell key={c}>
          {f === 0 && c === 0 && <span role="status" className="sr-only">Cargando</span>}
          <Barra className={cn('my-1 min-w-4', ANCHOS[(f + c * 2) % ANCHOS.length])} />
        </TableCell>
      ))}
    </TableRow>
  ));
};

const Bloque = ({ className, children, ...props }) => {
  const nodo = useRef(null);
  useRevelar(nodo);
  return <div ref={nodo} role="status" className={cn('aparece-despues', className)} {...props}>{children}</div>;
};

export const PantallaCargando = ({ filas = 9 }) => (
  <div role="status" className="aparece-despues">
    <span className="sr-only">Cargando</span>
    <div className="mb-8 flex items-center justify-between">
      <Barra className="h-6 w-56" />
      <Barra className="h-9 w-32 rounded-md" />
    </div>
    <div className="overflow-hidden rounded-lg border border-line bg-surface">
      <div className="h-9 border-b border-line bg-surface-2" />
      {Array.from({ length: filas }, (_, f) => (
        <div key={f} className="flex h-12 items-center gap-8 border-b border-line px-4 last:border-b-0">
          <Barra className="w-24" />
          <Barra className={cn('max-w-52', ANCHOS[f % ANCHOS.length])} />
          <Barra className="ml-auto w-20" />
          <Barra className="w-16" />
        </div>
      ))}
    </div>
  </div>
);

export const FormularioCargando = () => (
  <div role="status" className="aparece-despues">
    <span className="sr-only">Cargando</span>
    <div className="mb-6 flex items-center justify-between">
      <Barra className="h-6 w-64" />
      <Barra className="h-9 w-40 rounded-md" />
    </div>
    {[6, 3].map((campos) => (
      <div key={campos} className="mb-4 rounded-lg border border-line bg-surface p-5">
        <Barra className="mb-5 h-4 w-40" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
          {Array.from({ length: campos }, (_, i) => (
            <div key={i}>
              <Barra className="mb-2 w-20" />
              <Barra className="h-9 w-full rounded-md" />
            </div>
          ))}
        </div>
      </div>
    ))}
  </div>
);

export const LineasCargando = ({ filas = 4 }) => (
  <Bloque className="flex flex-col gap-4 py-3">
    <span className="sr-only">Cargando</span>
    {Array.from({ length: filas }, (_, f) => (
      <div key={f} className="flex items-center gap-6">
        <Barra className="w-28 shrink-0" />
        <Barra className={ANCHOS[f % ANCHOS.length]} />
      </div>
    ))}
  </Bloque>
);

export const TarjetasCargando = ({ cantidad = 8 }) => (
  <Bloque className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
    <span className="sr-only">Cargando</span>
    {Array.from({ length: cantidad }, (_, i) => (
      <div key={i} className="flex h-32 flex-col gap-3 rounded-lg border border-line bg-surface p-4">
        <Barra className="h-4 w-1/2" />
        <Barra className="w-4/5" />
        <Barra className="w-3/5" />
      </div>
    ))}
  </Bloque>
);

const COLUMNAS_GRAFICA = ['h-2/5', 'h-3/5', 'h-1/2', 'h-4/5', 'h-2/3', 'h-3/4', 'h-1/2', 'h-3/5'];

export const GraficaCargando = ({ alto }) => (
  <Bloque className="flex items-end gap-4 border-b border-line px-6" style={{ height: alto }}>
    <span className="sr-only">Cargando</span>
    {COLUMNAS_GRAFICA.map((altura, i) => <Barra key={i} className={cn('flex-1 rounded-b-none', altura)} />)}
  </Bloque>
);
