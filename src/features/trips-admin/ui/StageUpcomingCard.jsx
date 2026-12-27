import dayjs from 'dayjs';
import { usePermisos, PERMISOS } from '../../../shared/auth';
import { Insignia } from '../../../shared/ui/controles/insignia';
import { VisorDocumentos } from '../../../entities/trip';
import { useDocumentosDeEtapa } from '../model/useDocumentosDeEtapa';
import { BlFirmado, Comentarios, Documentos, Recorrido, TarjetaEtapa } from './piezasEtapa';
import { Suelto } from '../../../shared/ui/Estado';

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
 * @returns {object} La tarjeta.
 */
export const StageUpcomingCard = ({ etapa }) => {
  const { can } = usePermisos();
  const canManageInvoice = can(PERMISOS.VIAJES_INVOICES);

  const { firmados, otros, deParadas, ver, visor } = useDocumentosDeEtapa(etapa, canManageInvoice);

  return (
    <TarjetaEtapa
      etapa={etapa}
      derecha={canManageInvoice && etapa.ci_number && <Suelto className="text-xs">CI: {etapa.ci_number}</Suelto>}
      insignias={firmados.length > 0 && firmados.map((doc) => (
        <BlFirmado key={doc.id} documento={doc} onVer={ver} />
      ))}
    >
      <Recorrido
        etapa={etapa}
        etiquetaSalida="Fecha salida"
        fechaSalida={fechaDeSalida(etapa)}
        fechaEntrega={etapa.delivery_date ? dayjs(etapa.delivery_date).format('DD/MM/YY') : '--'}
        documentosDeParadas={deParadas}
        onVer={ver}
      />
      {etapa.comments && <Comentarios texto={etapa.comments} />}
      <div className="mt-auto border-t border-line pt-3">
        <h5 className="mb-2 text-xs font-semibold text-fg-muted">Documentos de la etapa</h5>
        {otros.length > 0
          ? <Documentos documentos={otros} onVer={ver} />
          : <p className="text-sm text-fg-subtle">Aún no se han subido documentos adicionales.</p>}
      </div>
      <VisorDocumentos {...visor} />
    </TarjetaEtapa>
  );
};
