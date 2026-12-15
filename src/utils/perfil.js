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
