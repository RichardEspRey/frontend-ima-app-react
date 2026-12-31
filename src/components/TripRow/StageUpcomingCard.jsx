import dayjs from 'dayjs';
import { useAuthStore } from '../../store/useAuthStore';
import { Badge } from '../ui/badge';
import { VisorDocumentos } from '../documentos/VisorDocumentos';
import { BlFirmado, Comentarios, Documentos, Recorrido, TarjetaEtapa } from './piezasEtapa';
import { useDocumentosDeEtapa } from './useDocumentosDeEtapa';
import { Suelto } from '@/components/ui/estado';

const fechaDeSalida = (etapa) => {
  if (etapa.date_of_departure) return dayjs(etapa.date_of_departure).format('DD/MM/YYYY');
  if (etapa.loading_date) return dayjs(etapa.loading_date).format('DD/MM/YY');
  return etapa.creation_date ? dayjs(etapa.creation_date).format('DD/MM/YY') : '--';
};

export const StageUpcomingCard = ({ etapa }) => {
  const user = useAuthStore((state) => state.user);
  const userPermissions = useAuthStore((state) => state.userPermissions);
  const isAdmin = String(user?.tipo_usuario || '').trim().toLowerCase() === 'admin';
  const canManageInvoice = isAdmin || userPermissions['viajes_invoice_fields'] === true;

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
