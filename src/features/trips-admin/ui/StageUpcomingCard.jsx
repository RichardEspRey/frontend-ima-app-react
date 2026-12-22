import dayjs from 'dayjs';
import { usePermisos, PERMISOS } from '../../../shared/auth';
import { Insignia } from '../../../shared/ui/controles/insignia';
import { BlFirmado, Comentarios, Documentos, Recorrido, TarjetaEtapa, separarDocumentos } from './piezasEtapa';

const fechaDeSalida = (etapa) => {
  if (etapa.date_of_departure) return dayjs(etapa.date_of_departure).format('DD/MM/YYYY');
  if (etapa.loading_date) return dayjs(etapa.loading_date).format('DD/MM/YY');
  return etapa.creation_date ? dayjs(etapa.creation_date).format('DD/MM/YY') : '--';
};

/**
 * Una etapa de un viaje que aún no sale.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.etapa La etapa.
 * @param {Function} props.getDocumentUrl Arma la dirección de un documento.
 * @returns {object} La tarjeta.
 */
export const StageUpcomingCard = ({ etapa, getDocumentUrl }) => {
  const { can } = usePermisos();
  const canManageInvoice = can(PERMISOS.VIAJES_INVOICES);

  const { firmados, otros } = separarDocumentos(etapa, canManageInvoice);

  return (
    <TarjetaEtapa
      etapa={etapa}
      derecha={canManageInvoice && etapa.ci_number && <Insignia>CI: {etapa.ci_number}</Insignia>}
      insignias={firmados.length > 0 && firmados.map((doc) => (
        <BlFirmado key={doc.document_id} doc={doc} getDocumentUrl={getDocumentUrl} />
      ))}
    >
      <Recorrido
        etapa={etapa}
        etiquetaSalida="Fecha salida"
        fechaSalida={fechaDeSalida(etapa)}
        fechaEntrega={etapa.delivery_date ? dayjs(etapa.delivery_date).format('DD/MM/YY') : '--'}
        getDocumentUrl={getDocumentUrl}
      />
      {etapa.comments && <Comentarios texto={etapa.comments} />}
      <div className="mt-auto border-t border-line pt-3">
        <h5 className="mb-2 text-xs font-semibold text-fg-muted">Documentos de la etapa</h5>
        {otros.length > 0
          ? <Documentos documentos={otros} getDocumentUrl={getDocumentUrl} />
          : <p className="text-sm text-fg-subtle">Aún no se han subido documentos adicionales.</p>}
      </div>
    </TarjetaEtapa>
  );
};
