import { ArrowDownIcon } from '@phosphor-icons/react/dist/csr/ArrowDown';
import { ArrowUpIcon } from '@phosphor-icons/react/dist/csr/ArrowUp';
import { BuildingsIcon } from '@phosphor-icons/react/dist/csr/Buildings';
import { ClockIcon } from '@phosphor-icons/react/dist/csr/Clock';
import { FileTextIcon } from '@phosphor-icons/react/dist/csr/FileText';
import { Insignia } from '../../../shared/ui/controles/insignia';
import { cn } from '../../../shared/ui/clases';

/**
 * La hora sin segundos.
 *
 * @param {string} timeStr Una hora `HH:mm:ss`.
 * @returns {string} La hora `HH:mm`, o vacío.
 */
export const formatTime = (timeStr) => (timeStr ? timeStr.substring(0, 5) : '');

/**
 * Aparta los BL firmados del resto y oculta los de facturación a quien no puede verlos.
 *
 * @param {object} etapa La etapa.
 * @param {boolean} canManageInvoice Si la persona ve lo de facturación.
 * @returns {{firmados: Array, otros: Array}} Los documentos por grupo.
 */
export const separarDocumentos = (etapa, canManageInvoice) => {
  const adjuntos = Array.isArray(etapa.documentos_adjuntos) ? etapa.documentos_adjuntos : [];
  const tipoDe = (d) => d.tipo_documento.toLowerCase();
  return {
    firmados: adjuntos.filter((d) => tipoDe(d) === 'bl_firmado'),
    otros: adjuntos.filter((d) => {
      if (tipoDe(d) === 'bl_firmado') return false;
      return canManageInvoice || (tipoDe(d) !== 'ci' && tipoDe(d) !== 'ima_invoice');
    }),
  };
};

/**
 * La dirección del viaje: Going Up en verde, Going Down en ámbar.
 *
 * @param {object} props Propiedades del componente.
 * @param {string} props.direccion La dirección.
 * @returns {(object|null)} La insignia.
 */
export const Direccion = ({ direccion }) => {
  if (!direccion) return null;
  const sube = direccion === 'Going Up';
  const Flecha = sube ? ArrowUpIcon : ArrowDownIcon;
  return <Insignia tono={sube ? 'exito' : 'aviso'}><Flecha weight="bold" />{direccion}</Insignia>;
};

/**
 * El enlace a un BL firmado.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.doc El documento.
 * @param {Function} props.getDocumentUrl Arma su dirección.
 * @returns {object} La insignia.
 */
export const BlFirmado = ({ doc, getDocumentUrl }) => (
  <Insignia tono="marca" href={getDocumentUrl(doc.path_servidor_real || doc.nombre_archivo)}>
    <FileTextIcon />BL firmado
  </Insignia>
);

/**
 * El marco de una etapa: número, dirección, compañía y su contenido.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.etapa La etapa.
 * @param {object} props.derecha Dato de la esquina derecha.
 * @param {object} props.insignias Insignias bajo la compañía.
 * @param {object} props.children El cuerpo.
 * @returns {object} La tarjeta.
 */
export const TarjetaEtapa = ({ etapa, derecha, insignias, children }) => (
  <article className="flex min-w-0 flex-col rounded-lg border border-line bg-surface">
    <header className="flex flex-col gap-2 border-b border-line px-4 py-3">
      <div className="flex min-h-[22px] items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h4 className="text-xs font-semibold text-fg-muted">Etapa {etapa.stage_number}</h4>
          <Direccion direccion={etapa.travel_direction} />
        </div>
        {derecha}
      </div>
      <p className="flex items-start gap-2 text-base leading-5 font-semibold text-fg">
        <BuildingsIcon className="mt-px size-[18px] shrink-0 text-fg-subtle" />
        {etapa.nombre_compania || 'Compañía sin nombre'}
      </p>
      {insignias && <div className="flex flex-wrap gap-1.5">{insignias}</div>}
    </header>
    <div className="flex flex-1 flex-col gap-4 px-4 py-3.5">{children}</div>
  </article>
);

const PUNTO = 'relative z-1 flex size-[18px] shrink-0 items-center justify-center rounded-full';

const Parada = ({ punto, ultima, lugar, etiqueta, fecha, hora, extra }) => (
  <li className="relative flex gap-3 pb-4 last:pb-0">
    {!ultima && <span className="absolute top-[18px] bottom-0 left-[8.5px] w-px bg-line-strong" />}
    {punto}
    <div className="flex min-w-0 flex-1 items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm leading-[18px] font-semibold text-fg-2">{lugar}</p>
        {extra && <div className="mt-1.5">{extra}</div>}
      </div>
      {(fecha || hora) && (
        <div className="shrink-0 text-right">
          {etiqueta && <p className="text-xs text-fg-subtle">{etiqueta}</p>}
          <p className="flex items-center justify-end gap-2 text-sm font-semibold text-fg">
            {fecha}
            {hora && <span className="flex items-center gap-1 text-fg-muted"><ClockIcon className="size-3.5" />{hora}</span>}
          </p>
        </div>
      )}
    </div>
  </li>
);

/**
 * Origen, paradas y destino en una línea, con sus fechas.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.etapa La etapa.
 * @param {string} props.etiquetaSalida Qué fecha es la de salida.
 * @param {string} props.fechaSalida La fecha de salida.
 * @param {string} props.fechaEntrega La fecha de entrega.
 * @param {Function} props.getDocumentUrl Arma la dirección de un documento.
 * @returns {object} El recorrido.
 */
export const Recorrido = ({ etapa, etiquetaSalida, fechaSalida, fechaEntrega, getDocumentUrl }) => {
  const paradas = Array.isArray(etapa.stops_in_transit) ? etapa.stops_in_transit : [];
  return (
    <ol className="flex list-none flex-col">
      <Parada
        punto={<span className={cn(PUNTO, 'border-[5px] border-(--fg-subtle) bg-surface')} />}
        lugar={etapa.origin || 'Sin origen especificado'}
        etiqueta={etiquetaSalida}
        fecha={fechaSalida}
      />
      {paradas.map((stop, i) => (
        <Parada
          key={i}
          punto={<span className={cn(PUNTO, 'border border-line-strong bg-surface text-2xs font-semibold text-fg-muted')}>{stop.stop_order || i + 1}</span>}
          lugar={stop.location}
          hora={formatTime(stop.time_of_delivery)}
          extra={stop.bl_firmado_doc && <BlFirmado doc={stop.bl_firmado_doc} getDocumentUrl={getDocumentUrl} />}
        />
      ))}
      <Parada
        ultima
        punto={<span className={cn(PUNTO, 'bg-accion')}><span className="size-1.5 rounded-full bg-white" /></span>}
        lugar={etapa.destination || 'Sin destino especificado'}
        etiqueta="Fecha entrega"
        fecha={fechaEntrega}
        hora={formatTime(etapa.time_of_delivery)}
      />
    </ol>
  );
};

/**
 * El comentario de una etapa.
 *
 * @param {object} props Propiedades del componente.
 * @param {string} props.texto El comentario.
 * @returns {object} El bloque.
 */
export const Comentarios = ({ texto }) => (
  <div className="rounded-md bg-(--amber-50) px-3 py-2">
    <p className="text-xs font-semibold text-(--amber-700)">Comentarios</p>
    <p className="mt-0.5 max-w-[65ch] text-sm break-words whitespace-pre-wrap text-fg-2">{texto}</p>
  </div>
);

/**
 * Los documentos de una etapa, cada uno con su enlace.
 *
 * @param {object} props Propiedades del componente.
 * @param {Array} props.documentos Los documentos.
 * @param {Function} props.getDocumentUrl Arma la dirección de cada uno.
 * @returns {object} Las insignias.
 */
export const Documentos = ({ documentos, getDocumentUrl }) => (
  <div className="flex flex-wrap gap-1.5">
    {documentos.map((doc) => (
      <Insignia key={doc.document_id} tono="contorno" href={getDocumentUrl(doc.path_servidor_real || doc.nombre_archivo)}>
        <FileTextIcon />{doc.tipo_documento.toUpperCase().replace(/_/g, ' ')}
      </Insignia>
    ))}
  </div>
);
