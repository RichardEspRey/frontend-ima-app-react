import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { useAuthStore } from '../store/useAuthStore';
import { sondear } from '../utils/sondeo';
import {
  consultarAvisosDeComentarios,
  consultarAvisosDeDespacho,
  consultarAvisosDeMantenimiento,
  consultarAvisosDeProgramacion,
  consultarAvisosSinDiesel,
  consultarAvisosDeMisSolicitudesGastos,
  consultarAvisosDeSolicitudesGastos,
  crearConsultaDeDiesel,
  crearConsultaDeDocumentos,
  crearConsultaDeSafety,
  obtenerMisCategorias,
} from '../services/avisos';
import { CATEGORIA, categoriasPorDefecto } from '../utils/avisos';
import notiSound from '../assets/sounds/update.mp3';

const DIARIO_MS = 60 * 1000;
const MANTENIMIENTO_MS = 5 * 60 * 1000;
const VIAJES_MS = 2 * 60 * 1000;
const VIAJES_OCULTA_MS = 5 * 60 * 1000;
const CATEGORIAS_MS = 5 * 60 * 1000;

const SIN_CATEGORIAS = new Set();

const useFuente = ({ activa, consultar, permitidas, visibleMs, ocultoMs }) => {
  const [avisos, setAvisos] = useState([]);
  const conocidas = useRef(null);

  useEffect(() => {
    conocidas.current = null;
    if (!activa) {
      setAvisos([]);
      return undefined;
    }

    let vigente = true;
    const detener = sondear(
      async () => {
        const respuesta = await consultar();
        if (!vigente) return;
        const lista = respuesta.filter((a) => permitidas.has(a.categoria));
        if (conocidas.current) {
          const nuevas = lista.filter((a) => !conocidas.current.has(a.id));
          nuevas.forEach((a) =>
            toast.info([a.titulo, a.subtitulo].filter(Boolean).join(' · '), { position: 'bottom-right' })
          );
          if (nuevas.length > 0) new Audio(notiSound).play().catch(() => {});
        }
        conocidas.current = new Set([...(conocidas.current ?? []), ...lista.map((a) => a.id)]);
        setAvisos(lista);
      },
      { visibleMs, ocultoMs }
    );
    return () => {
      vigente = false;
      detener();
    };
  }, [activa, consultar, permitidas, visibleMs, ocultoMs]);

  return avisos;
};

const useCategorias = (usuarioId, porDefecto) => {
  const [guardadas, setGuardadas] = useState(null);
  const [fallo, setFallo] = useState(false);
  const delServidor = useMemo(() => (guardadas === null ? null : new Set(guardadas.split(',').filter(Boolean))), [guardadas]);

  useEffect(() => {
    setGuardadas(null);
    setFallo(false);
    if (!usuarioId) return undefined;
    let vigente = true;
    const detener = sondear(
      async () => {
        try {
          const categorias = await obtenerMisCategorias(usuarioId);
          if (vigente) setGuardadas(categorias.slice().sort().join(','));
        } catch {
          if (vigente) setFallo(true);
        }
      },
      { visibleMs: CATEGORIAS_MS, ocultoMs: null }
    );
    return () => {
      vigente = false;
      detener();
    };
  }, [usuarioId]);

  return delServidor ?? (fallo ? porDefecto : SIN_CATEGORIAS);
};

export function useAvisosDerivados({ recibeInspecciones }) {
  const user = useAuthStore((estado) => estado.user);
  const permisos = useAuthStore((estado) => estado.userPermissions);
  const usuarioId = user?.id;
  const tipoUsuario = user?.tipo_usuario;
  const esAdmin = tipoUsuario?.toLowerCase() === 'admin';

  const porDefecto = useMemo(
    () =>
      categoriasPorDefecto({
        puede: (permiso) => Boolean(usuarioId) && (esAdmin || permisos?.[permiso] === true),
        recibeInspecciones: Boolean(usuarioId) && recibeInspecciones,
      }),
    [usuarioId, esAdmin, permisos, recibeInspecciones]
  );
  const categorias = useCategorias(usuarioId, porDefecto);
  const recibe = (...lista) => lista.some((categoria) => categorias.has(categoria));

  const consultarDiesel = useMemo(() => (usuarioId ? crearConsultaDeDiesel() : null), [usuarioId]);
  const consultarSafety = useMemo(() => (usuarioId ? crearConsultaDeSafety() : null), [usuarioId]);
  const consultarDocumentos = useMemo(() => (usuarioId ? crearConsultaDeDocumentos() : null), [usuarioId]);
  const consultarProgramacion = useCallback(() => consultarAvisosDeProgramacion(usuarioId), [usuarioId]);
  const consultarComentarios = useCallback(() => consultarAvisosDeComentarios(usuarioId), [usuarioId]);
  const consultarDespacho = useCallback(
    () => consultarAvisosDeDespacho({ id: usuarioId, tipo_usuario: tipoUsuario }),
    [usuarioId, tipoUsuario]
  );

  const diesel = useFuente({
    activa: recibe(CATEGORIA.DIESEL_STATE, CATEGORIA.DIESEL_FLEETONE),
    consultar: consultarDiesel,
    permitidas: categorias,
    visibleMs: DIARIO_MS,
    ocultoMs: DIARIO_MS,
  });
  const safety = useFuente({
    activa: recibe(CATEGORIA.SAFETY_LIBRO, CATEGORIA.SAFETY_DIESEL, CATEGORIA.SAFETY_PCMILLER),
    consultar: consultarSafety,
    permitidas: categorias,
    visibleMs: DIARIO_MS,
    ocultoMs: DIARIO_MS,
  });
  const documentos = useFuente({
    activa: recibe(CATEGORIA.DOC_POR_VENCER, CATEGORIA.DOC_VENCIDO, CATEGORIA.DOC_SEMANAL),
    consultar: consultarDocumentos,
    permitidas: categorias,
    visibleMs: DIARIO_MS,
    ocultoMs: DIARIO_MS,
  });
  const mantenimiento = useFuente({
    activa: recibe(CATEGORIA.SIN_FALLAS, CATEGORIA.SIN_INSPECCION),
    consultar: consultarAvisosDeMantenimiento,
    permitidas: categorias,
    visibleMs: MANTENIMIENTO_MS,
    ocultoMs: MANTENIMIENTO_MS,
  });
  const programacion = useFuente({
    activa: recibe(CATEGORIA.VIAJE_PROGRAMADO),
    consultar: consultarProgramacion,
    permitidas: categorias,
    visibleMs: VIAJES_MS,
    ocultoMs: VIAJES_OCULTA_MS,
  });
  const despacho = useFuente({
    activa: recibe(CATEGORIA.VIAJE_DESPACHO, CATEGORIA.VIAJE_DOCUMENTOS),
    consultar: consultarDespacho,
    permitidas: categorias,
    visibleMs: VIAJES_MS,
    ocultoMs: VIAJES_OCULTA_MS,
  });

  const comentarios = useFuente({
    activa: recibe(CATEGORIA.VIAJE_COMENTARIO),
    consultar: consultarComentarios,
    permitidas: categorias,
    visibleMs: VIAJES_MS,
    ocultoMs: VIAJES_OCULTA_MS,
  });

  const sinDiesel = useFuente({
    activa: recibe(CATEGORIA.VIAJE_SIN_DIESEL),
    consultar: consultarAvisosSinDiesel,
    permitidas: categorias,
    visibleMs: VIAJES_MS,
    ocultoMs: VIAJES_OCULTA_MS,
  });

  const consultarSolicitudesGastos = useCallback(() => consultarAvisosDeSolicitudesGastos(usuarioId), [usuarioId]);
  const solicitudesGastos = useFuente({
    activa: recibe(CATEGORIA.GASTO_ELIMINACION),
    consultar: consultarSolicitudesGastos,
    permitidas: categorias,
    visibleMs: VIAJES_MS,
    ocultoMs: VIAJES_OCULTA_MS,
  });
  const misSolicitudesGastos = useFuente({
    activa: recibe(CATEGORIA.GASTO_ELIMINACION_RESUELTA),
    consultar: consultarAvisosDeMisSolicitudesGastos,
    permitidas: categorias,
    visibleMs: VIAJES_MS,
    ocultoMs: VIAJES_OCULTA_MS,
  });

  return useMemo(
    () => [
      ...diesel, ...safety, ...documentos, ...mantenimiento, ...programacion, ...despacho, ...comentarios, ...sinDiesel,
      ...solicitudesGastos, ...misSolicitudesGastos,
    ],
    [diesel, safety, documentos, mantenimiento, programacion, despacho, comentarios, sinDiesel, solicitudesGastos, misSolicitudesGastos]
  );
}
