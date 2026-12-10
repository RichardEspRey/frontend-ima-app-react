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
