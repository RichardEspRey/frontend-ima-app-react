export const esGastoMXN = (gasto) =>
  String(gasto?.moneda || "").toUpperCase() === "MXN";

export const totalDeDetalles = (gasto) =>
  (gasto?.detalles ?? []).reduce((acc, d) => {
    const cant = parseFloat(d.cantidad_articulo ?? 0) || 0;
    const pu = parseFloat(d.precio_unitario ?? 0) || 0;
    return acc + cant * pu;
  }, 0);

export const totalUSD = (gasto) =>
  Number(gasto?.monto_total ?? 0) > 0
    ? Number(gasto.monto_total)
    : totalDeDetalles(gasto);

export const totalMXN = (gasto, mxnRate) => {
  const cantidadOriginal = Number(gasto?.cantidad_original ?? 0);
  const rate = parseFloat(mxnRate) || 0;

  if (esGastoMXN(gasto) && cantidadOriginal > 0) {
    return { valor: cantidadOriginal, esConvertido: false };
  }
  if (rate > 0) {
    return { valor: totalUSD(gasto) * rate, esConvertido: true };
  }
  return { valor: null, esConvertido: false };
};

// Monto total del gasto en la moneda en que se grafica su país.
// US: monto_total (USD). MX: la cantidad original capturada en pesos; si no se
// capturó, la suma de los conceptos, cuyos precios en México están en MXN.
export const montoTotalEnMonedaDelPais = (gasto) => {
  if (gasto?.pais === "MX") {
    const original = Number(gasto?.cantidad_original ?? 0);
    return original > 0 ? original : totalDeDetalles(gasto);
  }
  return totalUSD(gasto);
};

export const SIN_TIPO = "Sin tipo";

// Reparte `monto` entre los tipos de gasto de sus conceptos, en proporción al
// subtotal de cada concepto (o en partes iguales si todos están en 0).
// Devuelve { [tipo]: monto }; la suma siempre es igual a `monto`.
export const repartirPorTipo = (gasto, monto) => {
  if (!(monto > 0)) return {};
  const conceptos = (gasto?.detalles ?? []).map((d) => ({
    tipo: d.tipo_gasto || SIN_TIPO,
    subtotal: (parseFloat(d.cantidad_articulo ?? 0) || 0) * (parseFloat(d.precio_unitario ?? 0) || 0),
  }));
  if (conceptos.length === 0) return { [SIN_TIPO]: monto };

  const suma = conceptos.reduce((acc, c) => acc + c.subtotal, 0);
  return conceptos.reduce((acc, c) => {
    const parte = suma > 0 ? (c.subtotal / suma) * monto : monto / conceptos.length;
    acc[c.tipo] = (acc[c.tipo] || 0) + parte;
    return acc;
  }, {});
};

export const tipoGastoPrincipal = (gasto) => {
  const detalles = gasto?.detalles ?? [];
  return detalles.length > 0 ? detalles[detalles.length - 1]?.tipo_gasto || "" : "";
};
