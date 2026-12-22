import { ReceiptIcon } from '@phosphor-icons/react/dist/csr/Receipt';
import dayjs from 'dayjs';
import { API_BASE } from '../../../shared/config/env';
import { usePermisos, PERMISOS } from '../../../shared/auth';
import { Insignia } from '../../../shared/ui/controles/insignia';
import { BlFirmado, Comentarios, Documentos, Recorrido, TarjetaEtapa, separarDocumentos } from './piezasEtapa';

const fecha = (valor) => (valor ? dayjs(valor).format('DD/MM/YY') : '--');

const estadoInvoice = (etapa) => {
  if (etapa.has_invoice_generado) return { tono: 'exito', texto: 'Invoice generado' };
  const completa = etapa.ci_number && etapa.rate_tarifa && etapa.loading_date && etapa.delivery_date
    && etapa.origin && etapa.destination && etapa.invoice_number;
  return completa ? { tono: 'aviso', texto: 'Listo para invoice' } : { tono: 'error', texto: 'Falta info invoice' };
};

/**
 * Una etapa de un viaje en ruta o finalizado.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.etapa La etapa.
 * @param {Function} props.getDocumentUrl Arma la dirección de un documento.
 * @param {boolean} props.isCompleted Si el viaje ya terminó.
 * @returns {object} La tarjeta.
 */
export const StageNormalCard = ({ etapa, getDocumentUrl, isCompleted }) => {
  const { can } = usePermisos();
  const canManageInvoice = can(PERMISOS.VIAJES_INVOICES);

  const { firmados, otros } = separarDocumentos(etapa, canManageInvoice);
  const invoice = estadoInvoice(etapa);
  const tieneArchivo = etapa.has_invoice_generado && etapa.invoice_file_path;

  const tarifa = parseFloat(etapa.rate_tarifa) || 0;
  const millasPracticas = parseFloat(etapa.millas_pcmiller_practicas) || 0;
  const rateFinal = millasPracticas > 0 ? tarifa / millasPracticas : 0;

  const hayInsignias = canManageInvoice || firmados.length > 0;

  return (
    <TarjetaEtapa
      etapa={etapa}
      derecha={isCompleted && <Insignia tono="exito" className="tabular-nums">Rate: ${rateFinal.toFixed(2)}/mi</Insignia>}
      insignias={hayInsignias && (
        <>
          {canManageInvoice && etapa.ci_number && <Insignia>CI: {etapa.ci_number}</Insignia>}
          {firmados.map((doc) => <BlFirmado key={doc.document_id} doc={doc} getDocumentUrl={getDocumentUrl} />)}
          {canManageInvoice && (tieneArchivo ? (
            <Insignia tono="exito" href={`${API_BASE}/${etapa.invoice_file_path}`}><ReceiptIcon />Ver invoice</Insignia>
          ) : (
            <Insignia tono={invoice.tono}><ReceiptIcon />{invoice.texto}</Insignia>
          ))}
        </>
      )}
    >
      <Recorrido
        etapa={etapa}
        etiquetaSalida={Number(etapa.stage_number) === 1 ? 'Fecha salida' : 'Fecha carga'}
        fechaSalida={fecha(etapa.loading_date)}
        fechaEntrega={fecha(etapa.delivery_date)}
        getDocumentUrl={getDocumentUrl}
      />
      {etapa.comments && <Comentarios texto={etapa.comments} />}
      {otros.length > 0 && <div className="mt-auto"><Documentos documentos={otros} getDocumentUrl={getDocumentUrl} /></div>}
    </TarjetaEtapa>
  );
};
