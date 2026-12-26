/**
 * Lo nuevo de cada versión, en palabras de quien usa la app.
 *
 * Al publicar, `version` tiene que ser igual o menor que la de `package.json`: una nota de
 * una versión que todavía no está instalada no se enseña. La más nueva va primero.
 *
 * @type {Array.<{version: string, fecha: string, cambios: Array.<{titulo: string, texto: string}>}>}
 */
export const NOVEDADES = [
  {
    version: '1.6.9',
    fecha: '2026-12-26',
    cambios: [
      { titulo: 'Guardar sin duplicar', texto: 'Si se corta la conexión al guardar algo nuevo y lo intentas otra vez, queda uno solo. Aplica en gastos, viajes, diesel manual, órdenes, inspecciones, cotizaciones, personal, conductores, camiones y cajas, entre otros.' },
      { titulo: 'Trabajar sin conexión', texto: 'Puedes consultar la información que ya se había cargado, y la app te dice de cuándo es. También puedes editar viajes activos: los cambios y sus archivos se envían solos al volver la conexión.' },
      { titulo: 'Dos personas en el mismo viaje', texto: 'Si alguien más cambió el viaje mientras lo editabas, se conservan los cambios de los dos. Si ambos cambiaron lo mismo, la app te pide elegir.' },
      { titulo: 'Documentos de viaje', texto: 'Cada documento muestra su archivo y su vencimiento, y se abre dentro de la app. La ventana para subirlos es nueva: puedes soltar el archivo ahí y, al guardar, ves el avance.' },
      { titulo: 'Orden de servicio desde el gasto', texto: 'Al capturar un gasto de Mantenimiento puedes crear su orden de servicio ahí mismo y decir en qué reparación se usó cada concepto.' },
      { titulo: 'Formularios más claros', texto: 'En gastos, diesel y viajes, lo que falta se marca en su campo. Los montos aceptan comas y signo de pesos, y un gasto ya no se guarda sin fecha o con el año incompleto.' },
      { titulo: 'Menos pasos al capturar', texto: 'Las listas de operadores, camiones, cajas, compañías y bodegas ponen arriba lo último que elegiste. Nuevo gasto y Crear viaje abren con el último país que usaste.' },
      { titulo: 'Etapas plegables', texto: 'Al crear o editar un viaje puedes plegar las etapas para ver solo su ruta.' },
      { titulo: 'Listas por páginas', texto: 'Las listas largas se dividen en páginas para que la app responda mejor. La búsqueda y los totales siguen tomando en cuenta toda la lista.' },
      { titulo: 'Campana más precisa', texto: 'Ya no salen avisos repetidos ni de temas que no te corresponden.' },
      { titulo: 'Encuestas', texto: 'El filtro de operador ya muestra a todos los conductores.' },
      { titulo: 'Modo oscuro', texto: 'Las listas desplegables y los bordes ya se ven con los colores correctos.' },
    ],
  },
  {
    version: '1.6.8',
    fecha: '2026-12-23',
    cambios: [
      { titulo: 'Diseño nuevo', texto: 'Toda la app se renovó: tablas y formularios más claros, y las acciones de cada fila siempre a la vista. Desde tu nombre eliges modo claro u oscuro.' },
      { titulo: 'Buscar una pantalla', texto: 'Con Ctrl + K, o con la lupa de arriba, escribes el nombre de una pantalla y la abres.' },
      { titulo: 'Avisos de conexión', texto: 'Si algo no se pudo cargar, la pantalla lo dice y te deja reintentar.' },
      { titulo: 'Tamaño de la app', texto: 'En Mi perfil eliges qué tan grande se ve todo. Un tamaño menor muestra más información a la vez. Se guarda para ti en cada computadora.' },
      { titulo: 'Actualizar la app', texto: 'Mi perfil te dice si ya tienes la última versión y te deja descargar e instalar la nueva desde ahí.' },
      { titulo: 'Mi perfil', texto: 'Tus datos y la versión de la app. Se abre desde tu nombre, arriba a la derecha.' },
      { titulo: 'Avisos e indicadores en Inicio', texto: 'Los avisos se agrupan por tema y cada sección muestra cuántos tienes sin leer. Los indicadores muestran los últimos meses.' },
      { titulo: 'Campana', texto: 'Marca todo como leído o limpia lo que ya leíste. Lo leído se respeta aunque entres desde otra computadora.' },
      { titulo: 'Evidencias', texto: 'Al editar un gasto de viaje o una carga de diesel puedes agregar, reemplazar y quitar archivos.' },
      { titulo: 'Eliminar gastos con solicitud', texto: 'Si no tienes permiso para eliminar un gasto, pides que se elimine y quien lo revisa recibe un aviso.' },
      { titulo: 'Historial', texto: 'Con permiso, consulta quién cambió un gasto, un viaje o un operador, y qué cambió.' },
      { titulo: 'Reportes', texto: 'Los indicadores aparecen arriba y las gráficas son más claras.' },
    ],
  },
];
