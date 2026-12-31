const archivosDe = (cuerpo) => [...cuerpo.values()].filter((valor) => valor instanceof Blob).map((archivo) => archivo.size);

export const estadoDeSubida = (tamanos, cargado, total) => {
  const enTotal = tamanos.length;
  if (total > 0 && cargado >= total) return { numero: enTotal, total: enTotal, porcentaje: 100, termino: true };
  const deArchivos = tamanos.reduce((suma, tamano) => suma + tamano, 0);
  let restante = cargado - Math.max(0, total - deArchivos);
  let completos = 0;
  while (completos < enTotal - 1 && restante >= tamanos[completos]) {
    restante -= tamanos[completos];
    completos += 1;
  }
  const porcentaje = total > 0 ? Math.min(99, Math.floor((cargado / total) * 100)) : 0;
  return { numero: completos + 1, total: enTotal, porcentaje, termino: false };
};

export const textoDeSubida = ({ numero, total, termino }) => {
  if (termino) return 'Guardando…';
  return total === 1 ? 'Subiendo documento…' : `Subiendo ${numero} de ${total} documentos`;
};

export const seguirSubida = (cuerpo, avisar) => {
  const tamanos = avisar ? archivosDe(cuerpo) : [];
  if (tamanos.length === 0) return {};
  let anterior = estadoDeSubida(tamanos, 0, 0);
  avisar(anterior);
  return {
    alAvanzar: (cargado, total) => {
      const estado = estadoDeSubida(tamanos, cargado, total);
      if (Object.keys(estado).every((clave) => estado[clave] === anterior[clave])) return;
      anterior = estado;
      avisar(estado);
    },
  };
};

const SIN_CUERPO = new Set([204, 205, 304]);

export const enviarConAvance = (url, { method = 'POST', body, signal, alAvanzar }) =>
  new Promise((resolver, rechazar) => {
    if (signal?.aborted) {
      rechazar(signal.reason);
      return;
    }
    const peticion = new XMLHttpRequest();
    const cancelar = () => peticion.abort();
    const terminar = (accion) => {
      signal?.removeEventListener('abort', cancelar);
      accion();
    };
    const fallar = () => terminar(() => rechazar(new TypeError('Failed to fetch')));

    peticion.upload.onprogress = (e) => { if (e.lengthComputable) alAvanzar(e.loaded, e.total); };
    peticion.onload = () => terminar(() => {
      const cuerpo = SIN_CUERPO.has(peticion.status) ? null : peticion.responseText;
      resolver(new Response(cuerpo, { status: peticion.status, statusText: peticion.statusText }));
    });
    peticion.onerror = fallar;
    peticion.ontimeout = fallar;
    peticion.onabort = () => terminar(() => rechazar(signal?.reason ?? new DOMException('La petición se canceló', 'AbortError')));
    signal?.addEventListener('abort', cancelar, { once: true });
    peticion.open(method, url);
    peticion.send(body);
  });

export const instalarAvance = () => {
  if (window.fetch.__conAvance) return;
  const original = window.fetch.bind(window);
  const conAvance = (url, opciones) => (opciones?.alAvanzar ? enviarConAvance(url, opciones) : original(url, opciones));
  conAvance.__conAvance = true;
  window.fetch = conAvance;
};
