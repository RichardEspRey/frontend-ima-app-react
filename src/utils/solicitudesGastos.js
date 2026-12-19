import { CATEGORIA, fechaUtcALocal } from './avisos';

export const LARGO_MINIMO_MOTIVO = 10;
export const LARGO_MAXIMO_MOTIVO = 500;
export const PESTANA_SOLICITUDES = 'solicitudes';

export const MOTIVOS_SUGERIDOS = ['Gasto duplicado', 'Capturado por error', 'Monto equivocado, se volverá a capturar'];

export const validarMotivo = (texto) => {
  const limpio = String(texto ?? '').replace(/\s+/g, ' ').trim();
  if (limpio.length < LARGO_MINIMO_MOTIVO) {
    return { ok: false, error: `Explica por qué hay que eliminarlo (al menos ${LARGO_MINIMO_MOTIVO} letras).` };
  }
  return { ok: true, motivo: limpio.slice(0, LARGO_MAXIMO_MOTIVO) };
};

export const puedeEliminarGastos = ({ tipoUsuario, permisos }) =>
  String(tipoUsuario || '').toLowerCase() === 'admin' || permisos?.gastos_eliminar === true;

const montoCorto = (gasto) => {
  if (gasto?.monto === null || gasto?.monto === undefined) return '';
  const moneda = gasto.moneda === 'MXN' ? 'MXN' : 'USD';
  return `${Number(gasto.monto).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${moneda}`;
};

export const resumenDeGasto = (gasto) =>
  [gasto?.proveedor || gasto?.descripcion || '', gasto?.fecha || '', montoCorto(gasto)].filter(Boolean).join(' · ');

const recortar = (texto, largo) => {
  const limpio = String(texto ?? '').replace(/\s+/g, ' ').trim();
  return limpio.length > largo ? `${limpio.slice(0, largo - 1).trimEnd()}…` : limpio;
};

const DESTINO_SOLICITUDES = { ruta: '/admin-gastos-generales', estado: { pestana: PESTANA_SOLICITUDES } };

export const avisosDeSolicitudesPendientes = (solicitudes, { usuarioId } = {}) =>
  solicitudes
    .filter((s) => s.estado === 'pendiente' && !(usuarioId && String(s.solicitado_por) === String(usuarioId)))
    .map((s) => ({
      id: `solicitud-gasto-${s.id}`,
      categoria: CATEGORIA.GASTO_ELIMINACION,
      tipo: 'solicitud_eliminacion',
      titulo: `Solicitud para eliminar el gasto #${s.id_gasto}`,
      subtitulo: resumenDeGasto(s.gasto) || 'Gasto sin datos',
      detalle: `${s.solicitante || 'Alguien'}: «${recortar(s.motivo, 90)}»`,
      created_at: fechaUtcALocal(s.solicitado_en),
      destino: DESTINO_SOLICITUDES,
    }));

export const avisosDeMisSolicitudes = (solicitudes) =>
  solicitudes
    .filter((s) => s.estado === 'aprobada' || s.estado === 'rechazada')
    .map((s) => {
      const aprobada = s.estado === 'aprobada';
      return {
        id: `solicitud-gasto-resuelta-${s.id}`,
        categoria: CATEGORIA.GASTO_ELIMINACION_RESUELTA,
        tipo: 'solicitud_resuelta',
        titulo: aprobada ? `Se eliminó el gasto #${s.id_gasto}` : `No se eliminó el gasto #${s.id_gasto}`,
        subtitulo: aprobada ? 'Tu solicitud se aprobó' : 'Tu solicitud se rechazó',
        detalle: [s.revisor, s.nota_revision ? `«${recortar(s.nota_revision, 90)}»` : ''].filter(Boolean).join(': '),
        created_at: fechaUtcALocal(s.revisado_en),
        destino: { ruta: '/admin-gastos-generales' },
      };
    });
