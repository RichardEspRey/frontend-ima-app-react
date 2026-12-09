// "Driver" es la única categoría de chofer; cualquier otro tipo (Admin, Administrativo, etc.)
// se agrupa como Administradores, así los nombres inconsistentes en BD no rompen la división.
export const isDriver = (type) => String(type || '').trim().toLowerCase() === 'driver';

export const PERMISOS_MOVILES_DE_DRIVER = ['mis_viajes', 'mis_pagos'];

export const MAESTROS_MOVILES = ['mobile_viajes_admin'];

export const permisosMovilesPara = (features, type) => {
  const deDriver = (f) => PERMISOS_MOVILES_DE_DRIVER.includes(f.feature_key);
  return (features || []).filter((f) => (isDriver(type) ? deDriver(f) : !deDriver(f)));
};

const hoja = (f) => ({ name: f.name, featureKey: f.feature_key, description: f.description || f.feature_key });

export const arbolMovil = (features) => {
  const modulos = [];
  const porModulo = new Map();
  (features || []).forEach((f) => {
    const modulo = f.module || 'General';
    if (!porModulo.has(modulo)) {
      porModulo.set(modulo, []);
      modulos.push(modulo);
    }
    porModulo.get(modulo).push(f);
  });

  return modulos.map((modulo) => {
    const lista = porModulo.get(modulo);
    const maestro = lista.find((f) => MAESTROS_MOVILES.includes(f.feature_key));
    if (maestro) {
      return { ...hoja(maestro), subItems: lista.filter((f) => f !== maestro).map(hoja) };
    }
    if (lista.length === 1) return hoja(lista[0]);
    return { name: modulo, isGroupLabel: true, subItems: lista.map(hoja) };
  });
};
