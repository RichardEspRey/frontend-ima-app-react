// "Driver" es la única categoría de chofer; cualquier otro tipo (Admin, Administrativo, etc.)
// se agrupa como Administradores, así los nombres inconsistentes en BD no rompen la división.
export const isDriver = (type) => String(type || '').trim().toLowerCase() === 'driver';

export const PERMISOS_MOVILES_DE_DRIVER = ['mis_viajes', 'mis_pagos'];

// Mis viajes y Mis pagos son exclusivos de los Drivers: a ellos solo se les listan esos dos
// y a los administrativos se les listan todos los demás.
export const permisosMovilesPara = (features, type) => {
  const deDriver = isDriver(type);
  return (features || []).filter((f) => PERMISOS_MOVILES_DE_DRIVER.includes(f.feature_key) === deDriver);
};

export const MAESTROS_MOVILES = ['mobile_viajes_admin'];

export const GRUPO_PESTANAS_MOVILES = 'Pestañas del Administrador de Viajes';
export const GRUPO_AVANZADOS_MOVILES = 'Permisos Avanzados';
export const PERMISOS_AVANZADOS_MOVILES = ['mobile_viajes_invoice_fields', 'mobile_view_all_trips'];

export const grupoMovil = (featureKey) => {
  if (PERMISOS_AVANZADOS_MOVILES.includes(featureKey)) return GRUPO_AVANZADOS_MOVILES;
  if (String(featureKey || '').startsWith('mobile_viajes_tab_')) return GRUPO_PESTANAS_MOVILES;
  return null;
};

const ORDEN_GRUPOS = [null, GRUPO_PESTANAS_MOVILES, GRUPO_AVANZADOS_MOVILES];

const hoja = (f) => ({ name: f.name, featureKey: f.feature_key, description: f.description || f.feature_key });

const hojaAgrupada = (f) => {
  const group = grupoMovil(f.feature_key);
  return group ? { ...hoja(f), group } : hoja(f);
};

const porGrupo = (a, b) => ORDEN_GRUPOS.indexOf(a.group ?? null) - ORDEN_GRUPOS.indexOf(b.group ?? null);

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
      return { ...hoja(maestro), subItems: lista.filter((f) => f !== maestro).map(hojaAgrupada).sort(porGrupo) };
    }
    if (lista.length === 1) return hoja(lista[0]);
    return { name: modulo, isGroupLabel: true, subItems: lista.map(hoja) };
  });
};
