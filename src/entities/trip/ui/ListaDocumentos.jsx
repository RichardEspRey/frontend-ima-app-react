import { useState } from 'react';
import { EyeIcon } from '@phosphor-icons/react/dist/csr/Eye';
import { UploadSimpleIcon } from '@phosphor-icons/react/dist/csr/UploadSimple';
import { cn } from '../../../shared/ui/clases';
import { Boton } from '../../../shared/ui/controles/boton';
import { Tooltip } from '../../../shared/ui/controles/tooltip';
import { nombreArchivo, tieneArchivo, vigenciaDocumento } from '../model/documentos';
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
        {subido && <Boton size="sm" variant="contorno" className="px-2.5" aria-label={`Ver ${etiqueta}`} onClick={onVer}><EyeIcon />Ver</Boton>}
        {subido && !bloqueado && (
          <Tooltip texto="Reemplazar archivo">
            <Boton size="icono-sm" variant="discreto" aria-label={`Reemplazar ${etiqueta}`} onClick={onSubir}><UploadSimpleIcon /></Boton>
          </Tooltip>
        )}
        {!subido && !bloqueado && (
          <Boton size="sm" variant="contorno" className="px-2.5" aria-label={`Subir ${etiqueta}`} onClick={onSubir}><UploadSimpleIcon />Subir</Boton>
        )}
      </div>
    </li>
  );
};

/**
 * Los documentos de una etapa: cuáles hay, cuáles faltan, y cómo verlos o subirlos.
 *
 * @param {object} props Propiedades del componente.
 * @param {string} [props.titulo] Encabezado; con él se dice cuántos hay subidos.
 * @param {Array.<object>} props.documentos Los documentos, con `id`, `etiqueta` y `doc`.
 * @param {boolean} [props.disabled=false] Si no se puede editar; ver sigue disponible.
 * @param {Function} props.onSubir Recibe el id del documento a subir o reemplazar.
 * @returns {object} La lista.
 */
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
