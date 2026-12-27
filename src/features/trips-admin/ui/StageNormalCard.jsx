import { ReceiptIcon } from '@phosphor-icons/react/dist/csr/Receipt';
import dayjs from 'dayjs';
import { API_BASE } from '../../../shared/config/env';
import { usePermisos, PERMISOS } from '../../../shared/auth';
import { Insignia } from '../../../shared/ui/controles/insignia';
import { VisorDocumentos } from '../../../entities/trip';
import { useDocumentosDeEtapa } from '../model/useDocumentosDeEtapa';
import { BlFirmado, Comentarios, Documentos, Recorrido, TarjetaEtapa } from './piezasEtapa';
import { Estado, Suelto } from '../../../shared/ui/Estado';

const fecha = (valor) => (valor ? dayjs(valor).format('DD/MM/YY') : '--');

const estadoInvoice = (etapa) => {
  if (etapa.has_invoice_generado) return { forma: 'listo', texto: 'Invoice generado' };
  const completa = etapa.ci_number && etapa.rate_tarifa && etapa.loading_date && etapa.delivery_date
    && etapa.origin && etapa.destination && etapa.invoice_number;
  return completa ? { forma: 'casi', texto: 'Listo para invoice' } : { forma: 'alerta', texto: 'Falta info invoice' };
};

/**
 * Una etapa de un viaje en ruta o finalizado.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.etapa La etapa.
 * @param {boolean} props.isCompleted Si el viaje ya terminó.
 * @returns {object} La tarjeta.
 */
export const StageNormalCard = ({ etapa, isCompleted }) => {
  const { can } = usePermisos();
  const canManageInvoice = can(PERMISOS.VIAJES_INVOICES);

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
            <Insignia tono="contorno" href={`${API_BASE}/${etapa.invoice_file_path}`}><ReceiptIcon />Ver invoice</Insignia>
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
