export const iniciales = (nombre) =>
  String(nombre || '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0].toUpperCase())
    .join('') || '?';

const tieneAcceso = (item, permisos, esAdmin, soloConPermiso) => {
  const clave = item.featureKey ?? item.name;
  if (soloConPermiso.has(clave)) return permisos?.[clave] === true;
  return esAdmin || permisos?.[clave] === true;
};

export const seccionesConAcceso = (menu, permisos, esAdmin, soloConPermiso = new Set()) =>
  menu.reduce((acc, item) => {
    if (item.hideInSidebar) return acc;
    if (Array.isArray(item.subItems) && item.subItems.length > 0) {
      const subs = item.subItems.filter((sub) => !sub.hideInSidebar && tieneAcceso(sub, permisos, esAdmin, soloConPermiso));
      if (subs.length > 0) {
        acc.push({ nombre: item.name, ruta: subs[0].route, partes: subs.map((sub) => sub.name) });
      }
      return acc;
    }
    if (item.route && tieneAcceso(item, permisos, esAdmin, soloConPermiso)) {
      acc.push({ nombre: item.name, ruta: item.route, partes: [] });
    }
    return acc;
  }, []);

export const permisosEncendidos = (permisos) => Object.values(permisos || {}).filter((valor) => valor === true).length;

const ROLES = { admin: 'Administrador', administrador: 'Administrador', driver: 'Operador', operador: 'Operador' };

export const nombreDeRol = (tipo, { gestionaAccesos = false } = {}) => {
  const clave = String(tipo ?? '').trim().toLowerCase();
  const rol = ROLES[clave] ?? 'Usuario';
  if (rol === 'Usuario' && gestionaAccesos) return 'Administrador';
  return rol;
};

export const gestionaAccesos = (valor) => valor === true || valor === 1 || valor === '1';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

const partesDeFecha = (texto) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(texto ?? ''));
  if (!m) return null;
  const [anio, mes, dia] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (anio < 1900 || mes < 1 || mes > 12 || dia < 1 || dia > 31) return null;
  return { anio, mes, dia };
};

export const fechaLarga = (texto) => {
  const f = partesDeFecha(texto);
  return f ? `${f.dia} de ${MESES[f.mes - 1]} de ${f.anio}` : null;
};

export const antiguedad = (texto, hoy = new Date()) => {
  const f = partesDeFecha(texto);
  if (!f) return null;
  let meses = (hoy.getFullYear() - f.anio) * 12 + (hoy.getMonth() + 1 - f.mes);
  if (hoy.getDate() < f.dia) meses -= 1;
  if (meses < 0) return null;
  if (meses === 0) return 'Menos de un mes';
  const anios = Math.floor(meses / 12);
  const resto = meses % 12;
  const partes = [];
  if (anios > 0) partes.push(`${anios} ${anios === 1 ? 'año' : 'años'}`);
  if (resto > 0) partes.push(`${resto} ${resto === 1 ? 'mes' : 'meses'}`);
  return partes.join(' y ');
};
