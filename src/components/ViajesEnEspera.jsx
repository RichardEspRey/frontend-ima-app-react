import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Swal from '@/components/ui/dialogo';
import { Button } from '@/components/ui/button';
import { ESTADO, RUTA_POR_OP, enviarPendientes, escucharEspera, ponerEnEspera, quitarDeEspera, viajesEnEspera } from '../services/viajesEnEspera';
import { resumenConservados } from '../utils/choquesViaje';
import { escucharConexion, sinConexion } from '../utils/conexion';
import { sondear } from '../utils/sondeo';

const REINTENTO_MS = 30 * 1000;

const enEdicion = (tripId) => new RegExp(`/edit-trip[^/]*/${tripId}$`).test(window.location.hash);

const textoDe = ({ estado, mensaje }) => {
  if (estado === ESTADO.CHOQUE) return `${mensaje} Ábrelo y guarda para elegir qué se queda.`;
  if (estado === ESTADO.DETENIDO) return `No se envió: ${mensaje}`;
  return 'Cambios guardados en esta computadora, en espera de conexión.';
};

const ViajesEnEspera = ({ usuarioId }) => {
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
    const { isConfirmed } = await Swal.fire({
      title: `¿Descartar los cambios del ${viaje.titulo.toLowerCase()}?`,
      text: 'Los cambios y archivos en espera se borran de esta computadora. El viaje queda como está en el servidor.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Descartar',
      cancelButtonText: 'Cancelar',
    });
    if (isConfirmed) await quitarDeEspera(viaje.llave);
  };

  if (viajes.length === 0 && enviados.length === 0) return null;

  return (
    <ul role="status" className="max-h-36 divide-y divide-line overflow-y-auto border-b border-line bg-surface text-sm">
      {viajes.map((viaje) => (
        <li key={viaje.llave} className="flex items-center justify-between gap-4 px-4 py-1.5 lg:px-7">
          <span className="text-fg-muted"><strong className="font-semibold text-fg">{viaje.titulo}</strong> · {textoDe(viaje)}</span>
          <span className="flex shrink-0 gap-2">
            {viaje.estado !== ESTADO.DETENIDO && !viaje.invoices && (
              <Button size="sm" variant="contorno" onClick={() => navigate(`${RUTA_POR_OP[viaje.op]}/${viaje.tripId}`)}>Abrir</Button>
            )}
            {viaje.estado === ESTADO.DETENIDO && (
              <Button size="sm" variant="contorno" onClick={() => ponerEnEspera({ ...viaje, estado: ESTADO.ESPERA, mensaje: '' })}>Reintentar</Button>
            )}
            <Button size="sm" variant="discreto" onClick={() => descartar(viaje)}>Descartar</Button>
          </span>
        </li>
      ))}
      {enviados.map(({ llave, titulo, conservados }, indice) => (
        <li key={`${llave}-${indice}`} className="flex items-center justify-between gap-4 px-4 py-1.5 lg:px-7">
          <span className="text-fg-muted"><strong className="font-semibold text-fg">{titulo}</strong> · Los cambios en espera ya se guardaron. {resumenConservados(conservados)}</span>
          <Button size="sm" variant="discreto" onClick={() => setEnviados((previos) => previos.filter((_, i) => i !== indice))}>Entendido</Button>
        </li>
      ))}
    </ul>
  );
};

export default ViajesEnEspera;
