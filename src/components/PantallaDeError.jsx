import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';

const PantallaDeError = ({ titulo, mensaje, reporte, textoReintentar = 'Reintentar', onReintentar, onInicio, textoInicio = 'Ir al inicio', pantallaCompleta = false }) => {
  const [abierto, setAbierto] = useState(false);
  const [copiado, setCopiado] = useState(false);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(reporte);
      setCopiado(true);
    } catch {
      setAbierto(true);
    }
  };

  return (
    <div role="alert" className={cn('flex items-center justify-center p-6', pantallaCompleta ? 'min-h-screen bg-bg' : 'min-h-[60vh]')}>
      <div className="w-full max-w-[560px] rounded-lg border border-line bg-surface p-8">
        <h1 className="m-0 text-lg font-semibold text-fg">{titulo}</h1>
        <p className="mt-2 mb-0 text-sm text-fg-muted">{mensaje}</p>
        <div className="mt-6 flex flex-wrap gap-2">
          {onReintentar && <Button onClick={onReintentar}>{textoReintentar}</Button>}
          {onInicio && <Button variant="contorno" onClick={onInicio}>{textoInicio}</Button>}
          {reporte && <Button variant="discreto" onClick={copiar}>{copiado ? 'Reporte copiado' : 'Copiar reporte'}</Button>}
        </div>
        {reporte && (
          <div className="mt-6 border-t border-line pt-4">
            <Button variant="discreto" size="sm" className="-ml-3" aria-expanded={abierto} onClick={() => setAbierto((v) => !v)}>
              {abierto ? 'Ocultar detalle técnico' : 'Ver detalle técnico'}
            </Button>
            {abierto && (
              <pre className="mt-2 mb-0 max-h-60 overflow-auto rounded-md bg-surface-2 p-4 text-xs break-words whitespace-pre-wrap text-fg-muted select-text">
                {reporte}
              </pre>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default PantallaDeError;
