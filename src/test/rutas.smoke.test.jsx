import { describe, it, expect, beforeEach } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import App from "../app/App";
import { useAuthStore } from "../entities/session";

const RUTAS = [
  "/CrearViaje",
  "/Ifta",
  "/Inspeccion-final",
  "/ResiduoTrip",
  "/ResumenTrip/1",
  "/access-manager",
  "/admin-diesel",
  "/admin-drivers",
  "/admin-gastos",
  "/admin-gastos-generales",
  "/admin-service-order",
  "/admin-trailers",
  "/admin-trips",
  "/admin-trucks",
  "/afinaciones",
  "/autonomia",
  "/bitacora",
  "/cotizador",
  "/detalle-diesel/1",
  "/detalle-gastos/1",
  "/detalle-pago/1",
  "/edit-expense/1",
  "/edit-trip-complete/1",
  "/edit-trip-upcoming/1",
  "/edit-trip/1",
  "/estatus-cajas",
  "/editar-orden/1",
  "/editor-diesel/1/1",
  "/editor-gastos/1/1",
  "/encuestas",
  "/estatus-unidades",
  "/finanzas",
  "/home",
  "/ima-manager",
  "/inspecciones",
  "/llantas",
  "/margen",
  "/millasDriversTable",
  "/new-service-order",
  "/nomina",
  "/notifications-manager",
  "/paymentDrivers",
  "/personal",
  "/registros-afinaciones",
  "/reports",
  "/road-repairs",
  "/safety",
  "/ticketPayment/1",
  "/tracking",
  "/view-inventory"
];

async function montarRuta(ruta) {
  window.location.hash = "#" + ruta;
  const resultado = render(<App />);
  await waitFor(
    () => {
      expect(document.querySelector("main")).toBeInTheDocument();
      expect(document.querySelector("[data-cargando-pantalla]")).toBeNull();
    },
    { timeout: 12000 },
  );
  await act(async () => {
    await new Promise((listo) => setTimeout(listo, 0));
  });
  return resultado;
}

describe("humo: todas las rutas montan", () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: { id: 1, name: "Prueba", tipo_usuario: "admin", username: "prueba" },
      userPermissions: {},
      loading: false,
    });
  });

  it.each(RUTAS)("%s monta sin reventar", async (ruta) => {
    await montarRuta(ruta);
    expect(document.querySelector("main").childElementCount).toBeGreaterThan(0);
    expect(screen.queryByText("No se pudo mostrar esta pantalla")).toBeNull();
  });
});
