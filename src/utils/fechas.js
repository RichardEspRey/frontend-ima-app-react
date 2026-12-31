export const fechaCorta = (valor) => {
    if (!valor) return '—';
    const [fecha] = String(valor).split(' ');
    const [anio, mes, dia] = fecha.split('-');
    if (!anio || !mes || !dia) return String(valor);
    return `${Number(dia)}/${Number(mes)}/${anio}`;
};

export const fechaISOLocal = (fecha = new Date()) => {
    if (!(fecha instanceof Date) || Number.isNaN(fecha.getTime())) return '';
    const dos = (n) => String(n).padStart(2, '0');
    return `${String(fecha.getFullYear()).padStart(4, '0')}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`;
};

export const momentoDeCopia = (marca, ahora = new Date()) => {
    const fecha = new Date(marca);
    const hora = fecha.toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' });
    if (fechaISOLocal(fecha) === fechaISOLocal(ahora)) return `hoy a las ${hora}`;
    return `el ${fecha.toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })} a las ${hora}`;
};

export const ANIO_MINIMO = 2020;

const textoDeFecha = (valor) => (valor instanceof Date ? fechaISOLocal(valor) : String(valor ?? '').slice(0, 10));

export const fechaRazonable = (valor, hoy = new Date()) => {
    const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(textoDeFecha(valor));
    if (!partes) return false;
    const [anio, mes, dia] = partes.slice(1).map(Number);
    const real = new Date(anio, mes - 1, dia);
    return real.getMonth() === mes - 1 && real.getDate() === dia && anio >= ANIO_MINIMO && anio <= hoy.getFullYear() + 1;
};

export const problemaDeFechas = (fechas, hoy = new Date()) => {
    const mala = fechas.find(({ fecha }) => !fechaRazonable(fecha, hoy));
    if (!mala) return null;
    const texto = textoDeFecha(mala.fecha);
    if (!texto || texto.startsWith('0000')) return { titulo: 'Falta la fecha', texto: `Selecciona la ${mala.etiqueta}.` };
    return { titulo: 'Revisa la fecha', texto: `La ${mala.etiqueta} quedó como ${fechaCorta(texto)}. Escribe el año completo, por ejemplo ${hoy.getFullYear()}.` };
};
