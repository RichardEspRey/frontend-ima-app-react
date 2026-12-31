import { ReceiptIcon } from '@phosphor-icons/react/dist/csr/Receipt';
import dayjs from 'dayjs';
import { useAuthStore } from '../../store/useAuthStore';
import { Badge } from '../ui/badge';
import { VisorDocumentos } from '../documentos/VisorDocumentos';
import { BlFirmado, Comentarios, Documentos, Recorrido, TarjetaEtapa } from './piezasEtapa';
import { useDocumentosDeEtapa } from './useDocumentosDeEtapa';
import { Estado, Suelto } from '@/components/ui/estado';

const apiHost = import.meta.env.VITE_API_HOST;

const fecha = (valor) => (valor ? dayjs(valor).format('DD/MM/YY') : '--');

const estadoInvoice = (etapa) => {
  if (etapa.has_invoice_generado) return { forma: 'listo', texto: 'Invoice generado' };
  const completa = etapa.ci_number && etapa.rate_tarifa && etapa.loading_date && etapa.delivery_date
    && etapa.origin && etapa.destination && etapa.invoice_number;
  return completa ? { forma: 'casi', texto: 'Listo para invoice' } : { forma: 'alerta', texto: 'Falta info invoice' };
};

export const StageNormalCard = ({ etapa, isCompleted }) => {
  const user = useAuthStore((state) => state.user);
  const userPermissions = useAuthStore((state) => state.userPermissions);
  const isAdmin = String(user?.tipo_usuario || '').trim().toLowerCase() === 'admin';
  const canManageInvoice = isAdmin || userPermissions['viajes_invoice_fields'] === true;

  const { firmados, otros, deParadas, ver, visor } = useDocumentosDeEtapa(etapa, canManageInvoice);
  const invoice = estadoInvoice(etapa);
  const tieneArchivo = etapa.has_invoice_generado && etapa.invoice_file_path;

  const tarifa = parseFloat(etapa.rate_tarifa) || 0;
  const millasPracticas = parseFloat(etapa.millas_pcmiller_practicas) || 0;
  const rateFinal = millasPracticas > 0 ? tarifa / millasPracticas : 0;

  const hayInsignias = canManageInvoice || firmados.length > 0;

  return (
    <TarjetaEtapa
      etapa={etapa}
      derecha={isCompleted && <Suelto className="text-xs font-semibold">Rate: ${rateFinal.toFixed(2)}/mi</Suelto>}
      insignias={hayInsignias && (
        <>
          {canManageInvoice && etapa.ci_number && <Suelto className="text-xs">CI: {etapa.ci_number}</Suelto>}
          {firmados.map((doc) => <BlFirmado key={doc.id} documento={doc} onVer={ver} />)}
          {canManageInvoice && (tieneArchivo ? (
            <Badge tono="contorno" href={`${apiHost}/${etapa.invoice_file_path}`}><ReceiptIcon />Ver invoice</Badge>
          ) : (
            <Estado forma={invoice.forma} className="text-xs">{invoice.texto}</Estado>
          ))}
        </>
      )}
    >
      <Recorrido
        etapa={etapa}
        etiquetaSalida={Number(etapa.stage_number) === 1 ? 'Fecha salida' : 'Fecha carga'}
        fechaSalida={fecha(etapa.loading_date)}
        fechaEntrega={fecha(etapa.delivery_date)}
        documentosDeParadas={deParadas}
        onVer={ver}
      />
      {etapa.comments && <Comentarios texto={etapa.comments} />}
      {otros.length > 0 && <div className="mt-auto"><Documentos documentos={otros} onVer={ver} /></div>}
      <VisorDocumentos {...visor} />
    </TarjetaEtapa>
  );
};
