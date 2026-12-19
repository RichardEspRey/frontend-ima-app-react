export const TIPOS_AVISO = {
  bl: 'BL firmados',
  programacion: 'Programación de viajes',
  despacho: 'Despacho',
  documentos: 'Documentos de viaje',
  comentario: 'Comentarios de viaje',
  inspeccion: 'Inspecciones',
  mantenimiento: 'Mantenimiento',
  diesel: 'Diesel',
  sin_diesel: 'Viajes sin diesel',
  solicitud_eliminacion: 'Solicitudes para eliminar gastos',
  solicitud_resuelta: 'Respuestas a tus solicitudes',
  safety: 'Safety',
  doc_vencido: 'Documentos vencidos',
  doc_por_vencer: 'Documentos por vencer',
  doc_semanal: 'Resumen semanal de documentos',
};

export const FAMILIAS_AVISO = [
  { id: 'viajes', nombre: 'Viajes', tipos: ['bl', 'programacion', 'despacho', 'documentos', 'comentario'] },
  { id: 'reparaciones', nombre: 'Reparaciones', tipos: ['inspeccion', 'mantenimiento'] },
  { id: 'gastos', nombre: 'Gastos', tipos: ['solicitud_eliminacion', 'solicitud_resuelta'] },
  { id: 'diesel', nombre: 'Diesel', tipos: ['diesel', 'sin_diesel'] },
  { id: 'safety', nombre: 'Safety', tipos: ['safety'] },
  { id: 'documentos', nombre: 'Documentos', tipos: ['doc_vencido', 'doc_por_vencer', 'doc_semanal'] },
];

const OTROS = { id: 'otros', nombre: 'Otros avisos' };

export const familiaDeTipo = (tipo) => FAMILIAS_AVISO.find((f) => f.tipos.includes(tipo)) ?? OTROS;

export const agruparAvisosPorFamilia = (avisos = []) => {
  const porTipo = new Map();
  avisos.forEach((a) => {
    if (!porTipo.has(a.tipo)) porTipo.set(a.tipo, []);
    porTipo.get(a.tipo).push(a);
  });

  const familias = [...FAMILIAS_AVISO, OTROS].map((familia) => {
    const tipos = familia === OTROS
      ? [...porTipo.keys()].filter((t) => familiaDeTipo(t) === OTROS)
      : familia.tipos.filter((t) => porTipo.has(t));
    const grupos = tipos.map((tipo) => ({ tipo, titulo: TIPOS_AVISO[tipo] || 'Otros avisos', avisos: porTipo.get(tipo) }));
    const todos = grupos.flatMap((g) => g.avisos);
    return {
      id: familia.id,
      nombre: familia.nombre,
      grupos,
      total: todos.length,
      sinLeer: todos.filter((a) => !a.leida).length,
    };
  });

  return familias.filter((f) => f.grupos.length > 0);
};
