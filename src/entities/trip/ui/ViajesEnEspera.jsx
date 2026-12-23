import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { escucharConexion, sinConexion } from '../../../shared/api';
import { sondear } from '../../../shared/lib/sondeo';
import { notify } from '../../../shared/ui';
import { Boton } from '../../../shared/ui/controles/boton';
import { ESTADO, RUTA_POR_OP, enviarPendientes, escucharEspera, ponerEnEspera, quitarDeEspera, viajesEnEspera } from '../api/espera';
import { resumenConservados } from '../model/choques';

const REINTENTO_MS = 30 * 1000;

const enEdicion = (tripId) => new RegExp(`/edit-trip[^/]*/${tripId}$`).test(window.location.hash);

const textoDe = ({ estado, mensaje }) => {
  if (estado === ESTADO.CHOQUE) return `${mensaje} Ábrelo y guarda para elegir qué se queda.`;
  if (estado === ESTADO.DETENIDO) return `No se envió: ${mensaje}`;
  return 'Cambios guardados en esta computadora, en espera de conexión.';
};

/**
 * La franja con los viajes que esperan conexión. También es quien los envía.
 *
 * Va en el marco de la app, y no en la pantalla de viajes, para que se envíen desde
 * cualquier sitio.
 *
 * @param {object} props Propiedades del componente.
 * @param {(string|number)} props.usuarioId De quién son.
 * @returns {(object|null)} La franja, o nada si no hay viajes en espera.
 */
export const ViajesEnEspera = ({ usuarioId }) => {
  const [viajes, setViajes] = useState([]);
  const [enviados, setEnviados] = useState([]);
  const navigate = useNavigate();

  const leer = useCallback(() => {
    viajesEnEspera(usuarioId).then(setViajes).catch(() => setViajes([]));
  }, [usuarioId]);

  const enviar = useCallback(async () => {
    const nuevos = await enviarPendientes(usuarioId, { abierta: enEdicion });
    if (nuevos.length > 0) setEnviados((previos) => [...previos, ...nuevos]);
  }, [usuarioId]);

  useEffect(() => {
    leer();
    return escucharEspera(leer);
  }, [leer]);

  const hayPorEnviar = viajes.some((viaje) => viaje.estado === ESTADO.ESPERA);
  useEffect(() => {
    if (!hayPorEnviar) return undefined;
    const detener = sondear(enviar, { visibleMs: REINTENTO_MS });
    const soltar = escucharConexion(() => { if (!sinConexion()) enviar().catch(console.error); });
    return () => { detener(); soltar(); };
  }, [hayPorEnviar, enviar]);

  const descartar = async (viaje) => {
    const confirmado = await notify.confirmar({
      titulo: `¿Descartar los cambios del ${viaje.titulo.toLowerCase()}?`,
      mensaje: 'Los cambios y archivos en espera se borran de esta computadora. El viaje queda como está en el servidor.',
      confirmar: 'Descartar',
    });
    if (confirmado) await quitarDeEspera(viaje.llave);
  };

  if (viajes.length === 0 && enviados.length === 0) return null;

  return (
    <ul role="status" className="max-h-36 divide-y divide-line overflow-y-auto border-b border-line bg-surface text-sm">
      {viajes.map((viaje) => (
        <li key={viaje.llave} className="flex items-center justify-between gap-4 px-4 py-1.5 lg:px-7">
          <span className="text-fg-muted"><strong className="font-semibold text-fg">{viaje.titulo}</strong> · {textoDe(viaje)}</span>
          <span className="flex shrink-0 gap-2">
            {viaje.estado !== ESTADO.DETENIDO && !viaje.invoices && (
              <Boton size="sm" variant="contorno" onClick={() => navigate(`${RUTA_POR_OP[viaje.op]}/${viaje.tripId}`)}>Abrir</Boton>
            )}
            {viaje.estado === ESTADO.DETENIDO && (
              <Boton size="sm" variant="contorno" onClick={() => ponerEnEspera({ ...viaje, estado: ESTADO.ESPERA, mensaje: '' })}>Reintentar</Boton>
            )}
            <Boton size="sm" variant="discreto" onClick={() => descartar(viaje)}>Descartar</Boton>
          </span>
        </li>
      ))}
      {enviados.map(({ llave, titulo, conservados }, indice) => (
        <li key={`${llave}-${indice}`} className="flex items-center justify-between gap-4 px-4 py-1.5 lg:px-7">
          <span className="text-fg-muted"><strong className="font-semibold text-fg">{titulo}</strong> · Los cambios en espera ya se guardaron. {resumenConservados(conservados)}</span>
          <Boton size="sm" variant="discreto" onClick={() => setEnviados((previos) => previos.filter((_, i) => i !== indice))}>Entendido</Boton>
        </li>
      ))}
    </ul>
  );
};
