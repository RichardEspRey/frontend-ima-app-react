/**
 * Estructura del menú lateral.
 *
 * Cada entrada declara su `featureKey`, que es el permiso que la habilita. Ya no
 * hay `rolesPermitidos`: contenía nombres de personas ("Angeles", "Blanca",
 * "Candy", "Mia") y un "dev" que no corresponden a ningún valor de
 * `Users_credentials.type` —los únicos son Admin, Administrativo y Driver—, así
 * que nunca coincidían con nadie. Los permisos los resuelve `shared/auth`.
 */
/**
 * El permiso que deja entrar al Gestor de accesos solo para los operadores.
 *
 * No va dentro de `menuItemsConfig` porque el Gestor no es una entrada normal del
 * menú: el `Sidebar` lo agrega aparte. Se suma al árbol de permisos del panel de
 * cada usuario para que los administradores puedan concederlo.
 *
 * @type {{name: string, featureKey: string, route: string}}
 */
/**
 * Lo que solo ve quien tenga su permiso, aunque sea administrador: la bitácora, las
 * encuestas y el Gestor de KPIs. Lo usan la barra lateral y Mi perfil.
 *
 * @type {Set.<string>}
 */
export const SOLO_CON_PERMISO = new Set(['bitacora_ver', 'encuestas_ver', 'kpis_gestor']);

export const GESTOR_ACCESOS_DRIVERS = {
  name: "Gestor de accesos · solo Drivers",
  featureKey: "gestor_accesos_drivers",
  route: "/access-manager",
}

export const menuItemsConfig = [
  {
    name: "Inicio",
    featureKey: "inicio",
    route: "/home",
  },
  {
    name: "Mapa",
    featureKey: "mapa",
    route: "/tracking",
  },
  {
    name: "Reports",
    featureKey: "reports",
    route: "/reports",
  },

  {
    name: "IMA Manager",
    featureKey: "ima_manager",
    subItems: [
      {
        name: "Documentos",
        featureKey: "ima_documentos",
        route: "/ima-manager",
      },
      {
        name: "Conductores",
        featureKey: "ima_conductores",
        route: "/admin-drivers",
      },
      {
        name: "Camiones",
        featureKey: "ima_camiones",
        route: "/admin-trucks",
      },
      {
        name: "Cajas",
        featureKey: "ima_cajas",
        route: "/admin-trailers",
      },
    ],
  },

  {
    name: "Gastos",
    featureKey: "gastos",
    subItems: [
      {
        name: "Administrador de gastos",
        featureKey: "gastos_admin_general",
        route: "/admin-gastos-generales",
      },
      {
        name: "Gastos de diesel",
        featureKey: "gastos_diesel",
        route: "/admin-diesel",
      },
      {
        name: "Gastos de viajes",
        featureKey: "gastos_viajes",
        route: "/admin-gastos",
      },
      {
        name: "Eliminar gastos y revisar solicitudes",
        featureKey: "gastos_eliminar",
        route: null,
        hideInSidebar: true,
        group: "Permisos Avanzados",
      },
    ],
  },

  {
    name: "Mantenimientos",
    featureKey: "mantenimientos",
    subItems: [
      {
        name: "Correctivos",
        featureKey: "mant_inspeccion_final",
        route: "/mantenimiento",
      },
      // Las dos pantallas que "Correctivos" sustituye. Se ocultan del menú, no se
      // borran: sus rutas siguen vivas por si hay que volver a ellas mientras la
      // nueva se asienta.
      {
        name: "Inspección final",
        featureKey: "mant_inspeccion_final",
        route: "/Inspeccion-final",
        hideInSidebar: true,
      },
      {
        name: "Órdenes de servicio",
        featureKey: "mant_ordenes_servicio",
        route: "/admin-service-order",
        hideInSidebar: true,
      },
      {
        name: "Ver pestaña Inventario",
        featureKey: "mant_inventario",
        route: "/view-inventory",
        hideInSidebar: true,
        group: "Pestañas del Administrador de Ordenes de Servicio",
      },
      {
        name: "Autonomías",
        featureKey: "mant_autonomias",
        route: "/autonomia",
        hideInSidebar: true,
      },
      {
        name: "Preventivos",
        featureKey: "mant_afinaciones",
        route: "/afinaciones",
      },
      {
        name: "Llantas",
        featureKey: "mant_llantas",
        route: "/llantas",
      },
    ],
  },

  {
    name: "Viajes",
    featureKey: "viajes",
    subItems: [
      {
        name: "Cotizador",
        featureKey: "viajes_cotizador",
        route: "/cotizador",
      },
      {
        name: "Crear viaje",
        featureKey: "viajes_crear",
        route: "/CrearViaje",
        hideInSidebar: true,
      },
      {
        name: "Administrador de viajes",
        featureKey: "viajes_admin",
        route: "/admin-trips",
      },
      {
        name: "Ver pestaña Programación",
        featureKey: "viajes_tab_programacion",
        route: null,
        hideInSidebar: true,
        group: "Pestañas del Administrador de Viajes",
      },
      {
        name: "Ver pestaña Upcoming",
        featureKey: "viajes_tab_upcoming",
        route: null,
        hideInSidebar: true,
        group: "Pestañas del Administrador de Viajes",
      },
      {
        name: "Ver pestaña Despacho",
        featureKey: "viajes_tab_despacho",
        route: null,
        hideInSidebar: true,
        group: "Pestañas del Administrador de Viajes",
      },
      {
        name: "Ver pestaña En Ruta",
        featureKey: "viajes_tab_en_ruta",
        route: null,
        hideInSidebar: true,
        group: "Pestañas del Administrador de Viajes",
      },
      {
        name: "Ver pestaña Completados",
        featureKey: "viajes_tab_completados",
        route: null,
        hideInSidebar: true,
        group: "Pestañas del Administrador de Viajes",
      },
      {
        name: "Responder encuesta «Después del viaje»",
        featureKey: "encuesta_viaje_despues_responder",
        route: null,
        hideInSidebar: true,
        group: "Encuestas",
      },
      {
        name: "Visibilidad global de viajes",
        featureKey: "view_all_trips",
        route: null,
        hideInSidebar: true,
        group: "Permisos Avanzados",
      },
      {
        name: "Gestionar invoices en viajes",
        featureKey: "viajes_invoice_fields",
        route: null,
        hideInSidebar: true,
        group: "Permisos Avanzados",
      },
    ],
  },

  {
    name: "Safety",
    featureKey: "safety",
    subItems: [
      {
        name: "General",
        featureKey: "safety_general",
        route: "/safety",
      },
      {
        name: "IFTA",
        featureKey: "safety_ifta",
        route: "/Ifta",
      },
    ],
  },

  {
    name: "Finanzas",
    featureKey: "finanzas",
    subItems: [
      {
        name: "Nómina",
        featureKey: "finanzas_nomina",
        route: "/nomina",
      },
      {
        name: "Pagos",
        featureKey: "finanzas_pagos",
        route: "/paymentDrivers",
      },
      {
        name: "Ver pestaña Viajes US",
        featureKey: "finanzas_pagos_us",
        route: null,
        hideInSidebar: true,
        group: "Pestañas de Pagos",
      },
      {
        name: "Ver pestaña Viajes MX",
        featureKey: "finanzas_pagos_mx",
        route: null,
        hideInSidebar: true,
        group: "Pestañas de Pagos",
      },
      {
        name: "Ventas",
        featureKey: "finanzas_ventas",
        route: "/finanzas",
      },
      {
        name: "Margen",
        featureKey: "finanzas_margen",
        route: "/margen",
      },
    ],
  },
  {
    name: "Encuestas",
    featureKey: "encuestas_ver",
    route: "/encuestas",
  },
  {
    name: "Bitácora",
    featureKey: "bitacora_ver",
    route: "/bitacora",
  },
  {
    name: "Gestor de KPIs",
    featureKey: "kpis_gestor",
    route: "/kpis",
  },
  {
    name: "Editar metas de KPIs",
    featureKey: "kpis_metas",
    route: null,
    hideInSidebar: true,
  },
];
