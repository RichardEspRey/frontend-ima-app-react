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
