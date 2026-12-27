import { ArrowDownIcon } from '@phosphor-icons/react/dist/csr/ArrowDown';
import { ArrowUpIcon } from '@phosphor-icons/react/dist/csr/ArrowUp';
import { BuildingsIcon } from '@phosphor-icons/react/dist/csr/Buildings';
import { ClockIcon } from '@phosphor-icons/react/dist/csr/Clock';
import { FileTextIcon } from '@phosphor-icons/react/dist/csr/FileText';
import { Insignia } from '../../../shared/ui/controles/insignia';
import { cn } from '../../../shared/ui/clases';
import { Suelto } from '../../../shared/ui/Estado';

/**
 * La hora sin segundos.
 *
 * @param {string} timeStr Una hora `HH:mm:ss`.
 * @returns {string} La hora `HH:mm`, o vacío.
 */
export const formatTime = (timeStr) => (timeStr ? timeStr.substring(0, 5) : '');

/**
 * La dirección del viaje: la flecha dice hacia dónde va.
 *
 * @param {object} props Propiedades del componente.
 * @param {string} props.direccion La dirección.
 * @returns {(object|null)} La dirección.
 */
export const Direccion = ({ direccion }) => {
  if (!direccion) return null;
  const sube = direccion === 'Going Up';
  const Flecha = sube ? ArrowUpIcon : ArrowDownIcon;
  return <Suelto className="text-xs font-medium"><Flecha weight="bold" />{direccion}</Suelto>;
};

/**
 * La insignia de un BL firmado, que lo abre en el visor.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.documento El documento, de `documentoAdjunto`.
 * @param {Function} props.onVer Recibe su id.
 * @returns {object} La insignia.
 */
export const BlFirmado = ({ documento, onVer }) => (
  <Insignia tono="contorno" aria-label={`Ver ${documento.etiqueta}`} onClick={() => onVer(documento.id)}>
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
      {insignias && <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">{insignias}</div>}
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
 * @param {Array} [props.documentosDeParadas] El BL firmado de cada parada, en su posición.
 * @param {Function} props.onVer Recibe el id del documento a ver.
 * @returns {object} El recorrido.
 */
export const Recorrido = ({ etapa, etiquetaSalida, fechaSalida, fechaEntrega, documentosDeParadas = [], onVer }) => {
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
          extra={documentosDeParadas[i] && <BlFirmado documento={documentosDeParadas[i]} onVer={onVer} />}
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
 * Los documentos de una etapa, que se abren en el visor.
 *
 * @param {object} props Propiedades del componente.
 * @param {Array} props.documentos Los documentos.
 * @param {Function} props.onVer Recibe el id del que se quiere ver.
 * @returns {object} Las insignias.
 */
export const Documentos = ({ documentos, onVer }) => (
  <div className="flex flex-wrap gap-1.5">
    {documentos.map((documento) => (
      <Insignia key={documento.id} tono="contorno" aria-label={`Ver ${documento.etiqueta}`} onClick={() => onVer(documento.id)}>
        <FileTextIcon />{documento.etiqueta}
      </Insignia>
    ))}
  </div>
);
