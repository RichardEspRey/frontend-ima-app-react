/**
 * Una fecha de la API como `día/mes/año`.
 *
 * @param {string} valor La fecha, `YYYY-MM-DD` con o sin hora.
 * @returns {string} La fecha corta, o un guion si no hay.
 */
export const fechaCorta = (valor) => {
    if (!valor) return '—';
    const [fecha] = String(valor).split(' ');
    const [anio, mes, dia] = fecha.split('-');
    if (!anio || !mes || !dia) return String(valor);
    return `${Number(dia)}/${Number(mes)}/${anio}`;
};
