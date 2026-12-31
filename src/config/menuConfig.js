export const menuItemsConfig = [
  {
    name: "Inicio",
    featureKey: "inicio",
    route: "/home",
    rolesPermitidos: ["admin"],
  },
  {
    name: "Mapa",
    featureKey: "mapa",
    route: "/tracking",
    rolesPermitidos: ["admin"],
  },
  {
    name: "Reports",
    featureKey: "reports",
    route: "/reports",
    rolesPermitidos: ["admin"],
  },

  {
    name: "IMA Manager",
    featureKey: "ima_manager",
    rolesPermitidos: ["admin", "Angeles"],
    subItems: [
      {
        name: "Documentos",
        featureKey: "ima_documentos",
        route: "/ima-manager",
        rolesPermitidos: ["admin"],
      },
      {
        name: "Conductores",
        featureKey: "ima_conductores",
        route: "/admin-drivers",
        rolesPermitidos: ["admin", "Angeles"],
      },
      {
        name: "Camiones",
        featureKey: "ima_camiones",
        route: "/admin-trucks",
        rolesPermitidos: ["admin", "Angeles"],
      },
      {
        name: "Cajas",
        featureKey: "ima_cajas",
        route: "/admin-trailers",
        rolesPermitidos: ["admin", "Angeles"],
      },
    ],
  },

  {
    name: "Gastos",
    featureKey: "gastos",
    rolesPermitidos: ["admin", "Angeles", "Blanca", "Candy", "Mia"],
    subItems: [
      /*{
        name: "Nuevo gasto",
        featureKey: "gastos_nuevo",
        route: "/new-expense",
        rolesPermitidos: ["admin", "Angeles", "Mia"],
      },*/
      {
        name: "Administrador de gastos",
        featureKey: "gastos_admin_general",
        route: "/admin-gastos-generales",
        rolesPermitidos: ["admin", "Angeles"],
      },
      {
        name: "Gastos de diesel",
        featureKey: "gastos_diesel",
        route: "/admin-diesel",
        rolesPermitidos: ["admin", "Blanca", "Candy", "Mia"],
      },
      {
        name: "Gastos de viajes",
        featureKey: "gastos_viajes",
        route: "/admin-gastos",
        rolesPermitidos: ["admin", "Blanca", "Mia"],
      },
      {
        name: "Eliminar gastos y revisar solicitudes",
        featureKey: "gastos_eliminar",
        route: null,
        hideInSidebar: true,
        rolesPermitidos: ["admin"],
        group: "Permisos Avanzados",
      },
    ],
  },

  {
    name: "Mantenimientos",
    featureKey: "mantenimientos",
    rolesPermitidos: ["admin", "Angeles", "Candy"],
    subItems: [
      {
        name: "Correctivos",
        featureKey: "mant_inspeccion_final",
        route: "/mantenimiento",
        rolesPermitidos: ["admin", "Angeles", "Candy"],
      },
      // Las dos pantallas que "Correctivos" sustituye. Se ocultan del menú, no se
      // borran: sus rutas siguen vivas por si hay que volver a ellas mientras la
      // nueva se asienta.
      {
        name: "Inspección final",
        featureKey: "mant_inspeccion_final",
        route: "/Inspeccion-final",
        hideInSidebar: true,
        rolesPermitidos: ["admin", "Angeles", "Candy"],
      },
      {
        name: "Órdenes de servicio",
        featureKey: "mant_ordenes_servicio",
        route: "/admin-service-order",
        hideInSidebar: true,
        rolesPermitidos: ["admin", "Angeles", "Candy"],
      },
      {
        name: "Ver pestaña Inventario",
        featureKey: "mant_inventario",
        route: "/view-inventory",
        hideInSidebar: true,
        rolesPermitidos: ["admin", "Angeles", "Candy"],
        group: "Pestañas del Administrador de Ordenes de Servicio",
      },
      {
        name: "Autonomías",
        featureKey: "mant_autonomias",
        route: "/autonomia",
        hideInSidebar: true,
        rolesPermitidos: ["admin", "dev", "Angeles", "Candy"],
      },
      {
        name: "Preventivos",
        featureKey: "mant_afinaciones",
        route: "/afinaciones",
        rolesPermitidos: ["admin", "dev", "Angeles", "Candy"],
      },
      {
        name: "Llantas",
        featureKey: "mant_llantas",
        route: "/llantas",
        rolesPermitidos: ["admin", "dev", "Angeles", "Candy"],
      },
    ],
  },

  {
    name: "Viajes",
    featureKey: "viajes",
    rolesPermitidos: ["dev", "admin", "Candy", "Blanca"],
    subItems: [
      {
        name: "Cotizador",
        featureKey: "viajes_cotizador",
        route: "/cotizador",
        rolesPermitidos: ["admin"],
      },
      {
        name: "Crear viaje",
        featureKey: "viajes_crear",
        route: "/CrearViaje",
        hideInSidebar: true,
        rolesPermitidos: ["admin"],
      },
      {
        name: "Administrador de viajes",
        featureKey: "viajes_admin",
        route: "/admin-trips",
        rolesPermitidos: ["admin", "Blanca", "Candy", "Mia"],
      },
      {
        name: "Ver pestaña Programación",
        featureKey: "viajes_tab_programacion",
        route: null,
        hideInSidebar: true,
        rolesPermitidos: ["admin"],
        group: "Pestañas del Administrador de Viajes",
      },
      {
        name: "Ver pestaña Upcoming",
        featureKey: "viajes_tab_upcoming",
        route: null,
        hideInSidebar: true,
        rolesPermitidos: ["admin", "Blanca", "Candy"],
        group: "Pestañas del Administrador de Viajes",
      },
      {
        name: "Ver pestaña Despacho",
        featureKey: "viajes_tab_despacho",
        route: null,
        hideInSidebar: true,
        rolesPermitidos: ["admin", "Blanca", "Candy"],
        group: "Pestañas del Administrador de Viajes",
      },
      {
        name: "Ver pestaña En Ruta",
        featureKey: "viajes_tab_en_ruta",
        route: null,
        hideInSidebar: true,
        rolesPermitidos: ["admin", "Blanca", "Candy"],
        group: "Pestañas del Administrador de Viajes",
      },
      {
        name: "Ver pestaña Completados",
        featureKey: "viajes_tab_completados",
        route: null,
        hideInSidebar: true,
        rolesPermitidos: ["admin", "Blanca", "Candy"],
        group: "Pestañas del Administrador de Viajes",
      },
      {
        name: "Responder encuesta «Después del viaje»",
        featureKey: "encuesta_viaje_despues_responder",
        route: null,
        hideInSidebar: true,
        rolesPermitidos: [],
        group: "Encuestas",
      },
      {
        name: "Visibilidad global de viajes",
        featureKey: "view_all_trips",
        route: null,
        hideInSidebar: true,
        rolesPermitidos: ["admin"],
        group: "Permisos Avanzados",
      },
      {
        name: "Gestionar invoices en viajes",
        featureKey: "viajes_invoice_fields",
        route: null,
        hideInSidebar: true,
        rolesPermitidos: ["admin"],
        group: "Permisos Avanzados",
      },
    ],
  },

  {
    name: "Safety",
    featureKey: "safety",
    rolesPermitidos: ["admin"],
    subItems: [
      {
        name: "General",
        featureKey: "safety_general",
        route: "/safety",
        rolesPermitidos: ["admin", "dev"],
      },
      {
        name: "IFTA",
        featureKey: "safety_ifta",
        route: "/Ifta",
        rolesPermitidos: ["admin"],
      },
    ],
  },

  {
    name: "Finanzas",
    featureKey: "finanzas",
    rolesPermitidos: ["admin"],
    subItems: [
      {
        name: "Nómina",
        featureKey: "finanzas_nomina",
        route: "/nomina",
        rolesPermitidos: ["admin", "dev"],
      },
      {
        name: "Pagos",
        featureKey: "finanzas_pagos",
        route: "/paymentDrivers",
        rolesPermitidos: ["admin", "dev"],
      },
      {
        name: "Ver pestaña Viajes US",
        featureKey: "finanzas_pagos_us",
        route: null,
        hideInSidebar: true,
        rolesPermitidos: ["admin", "dev"],
        group: "Pestañas de Pagos",
      },
      {
        name: "Ver pestaña Viajes MX",
        featureKey: "finanzas_pagos_mx",
        route: null,
        hideInSidebar: true,
        rolesPermitidos: ["admin", "dev"],
        group: "Pestañas de Pagos",
      },
      {
        name: "Ventas",
        featureKey: "finanzas_ventas",
        route: "/finanzas",
        rolesPermitidos: ["admin"],
      },
      {
        name: "Margen",
        featureKey: "finanzas_margen",
        route: "/margen",
        rolesPermitidos: ["admin", "dev"],
      },
    ],
  },
  {
    name: "Encuestas",
    featureKey: "encuestas_ver",
    route: "/encuestas",
    rolesPermitidos: [],
  },
  {
    name: "Bitácora",
    featureKey: "bitacora_ver",
    route: "/bitacora",
    rolesPermitidos: [],
  },
  {
    name: "Gestor de KPIs",
    featureKey: "kpis_gestor",
    route: "/kpis",
    rolesPermitidos: [],
  },
  {
    name: "Editar metas de KPIs",
    featureKey: "kpis_metas",
    route: null,
    hideInSidebar: true,
    rolesPermitidos: [],
  },
];

export const SOLO_CON_PERMISO = new Set(['bitacora_ver', 'encuestas_ver', 'kpis_gestor']);

export const GESTOR_ACCESOS_DRIVERS = {
  name: "Gestor de accesos · solo Drivers",
  featureKey: "gestor_accesos_drivers",
  route: "/access-manager",
};
