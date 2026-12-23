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
    return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`;
};

export const momentoDeCopia = (marca, ahora = new Date()) => {
    const fecha = new Date(marca);
    const hora = fecha.toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' });
    if (fechaISOLocal(fecha) === fechaISOLocal(ahora)) return `hoy a las ${hora}`;
    return `el ${fecha.toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })} a las ${hora}`;
};
