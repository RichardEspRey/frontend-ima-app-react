import { useState } from 'react';
import { EyeIcon } from '@phosphor-icons/react/dist/csr/Eye';
import { UploadSimpleIcon } from '@phosphor-icons/react/dist/csr/UploadSimple';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Tooltip } from '@/components/ui/tooltip';
import { nombreArchivo, tieneArchivo, vigenciaDocumento } from '../../utils/documentosViaje';
import { IconoArchivo } from './IconoArchivo';
import { VisorDocumentos } from './VisorDocumentos';

const FilaDocumento = ({ documento, bloqueado, onVer, onSubir }) => {
  const { etiqueta, doc } = documento;
  const subido = tieneArchivo(doc);
  const vigencia = vigenciaDocumento(doc?.vencimiento);

  return (
    <li className={cn('flex min-w-0 items-center gap-3 rounded-lg border px-3 py-2.5', subido ? 'border-line bg-surface' : 'border-dashed border-line-strong')}>
      <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-md', subido ? 'bg-accion-suave text-marca-texto' : 'bg-surface-3 text-fg-subtle')}>
        <IconoArchivo doc={doc} className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-fg" title={etiqueta}>{etiqueta}</p>
        <p className="truncate text-xs text-fg-muted" title={nombreArchivo(doc) || undefined}>{subido ? nombreArchivo(doc) || 'Archivo sin nombre' : 'Sin archivo'}</p>
        {subido && doc.file && <p className="text-xs font-semibold text-(--amber-700)">Falta guardar el viaje</p>}
        {subido && vigencia && <p className="text-xs text-fg-subtle">{vigencia}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {subido && <Button size="sm" variant="contorno" className="px-2.5" aria-label={`Ver ${etiqueta}`} onClick={onVer}><EyeIcon />Ver</Button>}
        {subido && !bloqueado && (
          <Tooltip texto="Reemplazar archivo">
            <Button size="icono-sm" variant="discreto" aria-label={`Reemplazar ${etiqueta}`} onClick={onSubir}><UploadSimpleIcon /></Button>
          </Tooltip>
        )}
        {!subido && !bloqueado && (
          <Button size="sm" variant="contorno" className="px-2.5" aria-label={`Subir ${etiqueta}`} onClick={onSubir}><UploadSimpleIcon />Subir</Button>
        )}
      </div>
    </li>
  );
};

export const ListaDocumentos = ({ titulo, documentos, disabled = false, onSubir }) => {
  const [abiertoId, setAbiertoId] = useState(null);
  const subidos = documentos.filter((d) => tieneArchivo(d.doc));

  const reemplazar = (id) => {
    setAbiertoId(null);
    onSubir(id);
  };

  return (
    <div className="min-w-0">
      {titulo && (
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h3 className="text-sm font-semibold text-fg">{titulo}</h3>
          <p className="text-xs text-fg-muted tabular-nums">{subidos.length} de {documentos.length} subidos</p>
        </div>
      )}
      <ul className="grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-2">
        {documentos.map((documento) => (
          <FilaDocumento
            key={documento.id}
            documento={documento}
            bloqueado={disabled || documento.soloVer}
            onVer={() => setAbiertoId(documento.id)}
            onSubir={() => onSubir(documento.id)}
          />
        ))}
      </ul>
      <VisorDocumentos
        documentos={subidos}
        abiertoId={abiertoId}
        onCambiar={setAbiertoId}
        onCerrar={() => setAbiertoId(null)}
        onReemplazar={disabled ? undefined : reemplazar}
      />
    </div>
  );
};
