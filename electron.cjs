const { app, BrowserWindow, dialog, ipcMain, shell, Menu } = require("electron");
const path = require("path");
const fs = require("fs");
const { autoUpdater } = require("electron-updater");

let win; // ventana global

// -------------------------------
//  ZOOM DESDE EL MENÚ
// -------------------------------
// El zoom por gestos/atajos está bloqueado (ver createWindow); el usuario lo
// elige desde el menú "Zoom" y se guarda en userData para mantenerlo al reiniciar.
const ZOOM_MIN = 25;
const ZOOM_MAX = 300;
const ZOOM_PRESETS = [50, 67, 75, 80, 90, 100, 110, 125, 150, 175, 200];
const zoomFile = () => path.join(app.getPath("userData"), "zoom.json");

/**
 * Indica si un porcentaje de zoom es aplicable.
 *
 * @param {*} percent El valor a revisar.
 * @returns {boolean} `true` si es un número dentro de los límites.
 */
const zoomValido = (percent) => Number.isFinite(percent) && percent >= ZOOM_MIN && percent <= ZOOM_MAX;

let zooms = { percent: 100, usuarios: {}, ultimo: null };
let usuarioZoom = null;
let zoomPercent = 100;

/**
 * Lee los tamaños guardados: el de la computadora y el de cada persona.
 *
 * @returns {{percent: number, usuarios: object, ultimo: (string|null)}} Lo guardado.
 */
function leerZooms() {
  try {
    const guardado = JSON.parse(fs.readFileSync(zoomFile(), "utf8"));
    return {
      percent: zoomValido(guardado.percent) ? guardado.percent : 100,
      usuarios: Object.fromEntries(
        Object.entries(guardado.usuarios ?? {}).filter(([, percent]) => zoomValido(percent)),
      ),
      ultimo: guardado.ultimo ?? null,
    };
  } catch {
    return { percent: 100, usuarios: {}, ultimo: null };
  }
}

/**
 * Guarda los tamaños en userData.
 *
 * @returns {void}
 */
function guardarZooms() {
  try {
    fs.writeFileSync(zoomFile(), JSON.stringify(zooms));
  } catch (err) {
    console.error("[zoom]", err);
  }
}

/**
 * El tamaño de una persona; si no ha elegido, el de la computadora.
 *
 * @param {(string|null)} usuario Id de la persona.
 * @returns {number} El porcentaje.
 */
const zoomDe = (usuario) => zooms.usuarios[usuario] ?? zooms.percent;

/**
 * Pinta la ventana con un tamaño y lo avisa al menú y a la pantalla.
 *
 * @param {number} percent El porcentaje.
 * @returns {void}
 */
function mostrarZoom(percent) {
  zoomPercent = percent;
  if (win && !win.isDestroyed()) {
    win.webContents.setZoomFactor(zoomPercent / 100);
    win.webContents.send("zoom_changed", zoomPercent);
  }
  construirMenu();
}

/**
 * Cambia el tamaño y lo guarda para quien tiene la sesión, o para la computadora
 * si nadie ha entrado.
 *
 * @param {number} percent El porcentaje elegido.
 * @returns {void}
 */
function aplicarZoom(percent) {
  const elegido = Math.round(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, percent)));
  if (usuarioZoom) zooms.usuarios[usuarioZoom] = elegido;
  else zooms.percent = elegido;
  guardarZooms();
  mostrarZoom(elegido);
}

// Ventana pequeña para escribir un % (Electron no tiene un prompt nativo)
function pedirZoomPersonalizado() {
  const prompt = new BrowserWindow({
    parent: win,
    modal: true,
    width: 320,
    height: 170,
    resizable: false,
    minimizable: false,
    maximizable: false,
    title: "Zoom personalizado",
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, "preload.js") },
  });
  prompt.setMenu(null);

  const html = `<!doctype html><html><head><meta charset="utf-8">
  <style>
    body { font-family: Segoe UI, sans-serif; margin: 16px; font-size: 14px; }
    input { width: 80px; font-size: 14px; padding: 4px; }
    .acciones { margin-top: 16px; text-align: right; }
    button { font-size: 13px; padding: 4px 14px; margin-left: 6px; }
  </style></head><body>
  <label>Zoom (${ZOOM_MIN}% - ${ZOOM_MAX}%):
    <input id="v" type="number" min="${ZOOM_MIN}" max="${ZOOM_MAX}" value="${zoomPercent}" autofocus> %
  </label>
  <div class="acciones">
    <button id="cancelar">Cancelar</button>
    <button id="ok">Aplicar</button>
  </div>
  <script>
    const v = document.getElementById('v');
    v.select();
    const aplicar = () => { window.electron.zoomPersonalizado(Number(v.value)); window.close(); };
    document.getElementById('ok').onclick = aplicar;
    document.getElementById('cancelar').onclick = () => window.close();
    v.addEventListener('keydown', e => {
      if (e.key === 'Enter') aplicar();
      if (e.key === 'Escape') window.close();
    });
  </script></body></html>`;

  prompt.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(html));
}

ipcMain.on("zoom-personalizado", (_e, percent) => {
  if (Number.isFinite(percent) && percent > 0) aplicarZoom(percent);
});

ipcMain.handle("zoom-actual", () => zoomPercent);

ipcMain.on("zoom-usuario", (_e, id) => {
  const usuario = id == null ? null : String(id);
  if (usuario === usuarioZoom) return;
  usuarioZoom = usuario;
  zooms.ultimo = usuario;
  guardarZooms();
  if (zoomDe(usuario) !== zoomPercent) mostrarZoom(zoomDe(usuario));
});

function construirMenu() {
  const template = [
    { role: "fileMenu" },
    { role: "editMenu" },
    {
      label: "Ver",
      submenu: [
        { role: "reload", label: "Recargar" },
        { role: "forceReload", label: "Forzar recarga" },
        { role: "toggleDevTools", label: "Herramientas de desarrollo" },
        { type: "separator" },
        { role: "togglefullscreen", label: "Pantalla completa" },
      ],
    },
    {
      label: `Zoom (${zoomPercent}%)`,
      submenu: [
        ...ZOOM_PRESETS.map((p) => ({
          label: `${p}%`,
          type: "radio",
          checked: zoomPercent === p,
          click: () => aplicarZoom(p),
        })),
        { type: "separator" },
        { label: "Personalizado…", click: pedirZoomPersonalizado },
        { label: "Restablecer (100%)", click: () => aplicarZoom(100) },
      ],
    },
    { role: "windowMenu" },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}


// Cada cuanto se busca una version nueva con la app abierta. Antes solo se
// buscaba al arrancar y al iniciar sesion, asi que quien dejaba la app abierta
// todo el dia no se enteraba de que habia actualizacion.
const INTERVALO_BUSQUEDA_MS = 15 * 60 * 1000;
let versionDisponible = null;
let descargando = false;
let descargada = false;
let faseActualizacion = "reposo";
let porcentajeDescarga = 0;

/**
 * En qué va la actualización, para que el aviso, el menú y Mi perfil digan lo mismo.
 *
 * @returns {{fase: string, version: (string|null), porcentaje: number}} El estado.
 */
const estadoActualizacion = () => ({
  fase: faseActualizacion,
  version: versionDisponible,
  porcentaje: porcentajeDescarga,
});

/**
 * Cambia la fase de la actualización y se lo manda a la ventana.
 *
 * @param {string} fase `reposo`, `buscando`, `al-dia`, `sin-respuesta`, `disponible`, `descargando` o `lista`.
 * @returns {void}
 */
function cambiarFase(fase) {
  faseActualizacion = fase;
  if (win && !win.isDestroyed()) win.webContents.send("update_state", estadoActualizacion());
}

/**
 * Busca una version nueva, salvo en desarrollo o si ya se esta bajando una.
 *
 * Con una version ya encontrada no pasa por `buscando`: el boton de actualizar
 * desapareceria un momento en cada busqueda periodica.
 *
 * @returns {void}
 */
function buscarActualizacion() {
  if (process.env.IS_DEV || descargando || descargada) return;
  if (!versionDisponible) cambiarFase("buscando");
  autoUpdater
    .checkForUpdates()
    .then((resultado) => {
      if (!resultado && faseActualizacion === "buscando") cambiarFase("reposo");
    })
    .catch(() => {});
}

// Protocolos que se pueden abrir en el navegador del sistema. Lista blanca a
// proposito: shell.openExternal se lo entrega al sistema operativo, asi que un
// esquema inesperado puede lanzar cualquier programa instalado. La API viaja por
// HTTP en claro, asi que la URL de un documento puede venir alterada.
const PROTOCOLOS_EXTERNOS = ["http:", "https:", "mailto:"];

/**
 * Indica si una URL se puede entregar al sistema operativo sin riesgo.
 *
 * @param {string} url La URL a evaluar.
 * @returns {boolean} `true` si su protocolo esta en la lista blanca.
 */
function esExternaSegura(url) {
  try {
    return PROTOCOLOS_EXTERNOS.includes(new URL(url).protocol);
  } catch {
    return false;
  }
}

function createWindow() {
  win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      nodeIntegrationInWorker: false,
      webviewTag: false,
      allowRunningInsecureContent: false,
      sandbox: true,
      spellcheck: false,
    },
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (esExternaSegura(url)) shell.openExternal(url);
    return { action: "deny" };
  });

  win.webContents.on("will-navigate", (event, url) => {
    if (!url.startsWith("file://")) event.preventDefault();
  });

  // La app no usa camara, microfono, ubicacion ni notificaciones del sistema.
  // Sin este manejador, Electron concede varios de esos permisos sin preguntar.
  win.webContents.session.setPermissionRequestHandler((_wc, _permiso, conceder) => {
    conceder(false);
  });

  win.webContents.session.setPermissionCheckHandler(() => false);

  // Un preload que no se pueda cargar dejaria la ventana sin puente de IPC y con
  // la app pintando a medias; es mejor saberlo que verlo como un fallo raro.
  win.webContents.on("preload-error", (_event, ruta, error) => {
    dialog.showErrorBox("Error al iniciar", `No se pudo cargar ${ruta}: ${error.message}`);
  });

  // Carga el frontend compilado por Vite usando path.join (Súper seguro)
  win.loadFile(path.join(__dirname, "dist", "index.html"));

  // -------------------------------
  //  BLOQUEO DE ZOOM
  // -------------------------------
  // Electron habilita por defecto el pinch-to-zoom del trackpad y los atajos
  // Ctrl+Plus/Ctrl+Minus/Ctrl+0. Un gesto accidental (ej. al mover el mouse/trackpad
  // hacia el sidebar para cambiar de módulo) dispara ese zoom nativo de Chromium,
  // recortando las tablas. Desactivamos ambos mecanismos y aplicamos el zoom que
  // el usuario eligió en el menú "Zoom" (100% por defecto).
  win.webContents.on("did-finish-load", () => {
    win.webContents.setZoomFactor(zoomPercent / 100);
    win.webContents.setVisualZoomLevelLimits(1, 1); // bloquea pinch-zoom del trackpad
  });

  win.webContents.on("did-navigate-in-page", () => {
    win.webContents.setZoomFactor(zoomPercent / 100);
  });

  // Si algo cambia el zoom por fuera del menú (Ctrl+rueda, atajos, etc.),
  // se regresa al valor elegido en el menú "Zoom".
  win.webContents.on("zoom-changed", () => {
    win.webContents.setZoomFactor(zoomPercent / 100);
  });

  win.webContents.on("before-input-event", (event, input) => {
    const isZoomKey = ["+", "-", "=", "0", "Add", "Subtract"].includes(input.key);
    if ((input.control || input.meta) && isZoomKey) {
      event.preventDefault();
    }
  });
}

// -------------------------------
//  LÓGICA DE AUTO-ACTUALIZACIÓN
// -------------------------------
autoUpdater.autoDownload = false; // No descarga automáticamente
autoUpdater.autoInstallOnAppQuit = true; // Instala al cerrar

//  1) Avisar a React si hay nueva versión o si ya está al día
autoUpdater.on("update-available", (info) => {
  versionDisponible = info?.version || versionDisponible || "nueva";
  if (!descargando && !descargada) cambiarFase("disponible");
});

autoUpdater.on("update-not-available", () => {
  if (descargando || descargada) return;
  versionDisponible = null;
  cambiarFase("al-dia");
});

ipcMain.handle("update-state", () => estadoActualizacion());

//  2) Descargar cuando React lo solicite
ipcMain.on("download-update", () => {
  if (descargando || descargada || !versionDisponible) return;
  descargando = true;
  porcentajeDescarga = 0;
  cambiarFase("descargando");
  autoUpdater.downloadUpdate().catch(() => {});
});

//  3) Instalar al finalizar la descarga
autoUpdater.on("update-downloaded", () => {
  descargando = false;
  descargada = true;
  cambiarFase("lista");
  dialog
    .showMessageBox(win, {
      title: "Actualización lista para instalar",
      message:
        "La nueva versión se descargó correctamente. Se instalará al reiniciar.",
      buttons: ["Reiniciar ahora", "Después"],
    })
    .then((result) => {
      if (result.response === 0) {
        autoUpdater.quitAndInstall(false, true);
      }
    });
});

ipcMain.on("install-update", () => {
  if (descargada) autoUpdater.quitAndInstall(false, true);
});

//Estado de descarga
autoUpdater.on("download-progress", (progress) => {
  if (!descargando) return;
  porcentajeDescarga = progress.percent;
  cambiarFase("descargando");
});

//  4) Mostrar errores si algo falla
autoUpdater.on("error", (error) => {
  // Buscar falla cada vez que no hay red; con la busqueda periodica eso abriria
  // un cuadro de error cada 15 minutos. El cuadro queda para cuando falla una
  // descarga que la persona pidio.
  console.error("[actualizacion]", error);
  if (descargada) return;
  const fallaDescarga = descargando;
  descargando = false;
  cambiarFase(versionDisponible ? "disponible" : "sin-respuesta");
  if (!fallaDescarga) return;
  dialog.showErrorBox(
    "No se pudo descargar la actualización",
    `Revisa tu conexión e inténtalo de nuevo.\n\n${error?.message ?? "Error desconocido"}`,
  );
});

//  5) React puede pedir verificar actualizaciones
ipcMain.on("check-for-updates", () => {
  buscarActualizacion();
});

// -------------------------------
// CICLO DE VIDA DE LA APP
// -------------------------------
app.whenReady().then(() => {
  zooms = leerZooms();
  zoomPercent = zoomDe(zooms.ultimo);
  construirMenu();
  createWindow();

  // En producción, busca actualizaciones automáticamente
  buscarActualizacion();
  setInterval(buscarActualizacion, INTERVALO_BUSQUEDA_MS);

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
