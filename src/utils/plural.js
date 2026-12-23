export const contar = (cantidad, uno, varios = `${uno}s`) => `${cantidad} ${Number(cantidad) === 1 ? uno : varios}`;
