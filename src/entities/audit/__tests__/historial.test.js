import { describe, it, expect } from 'vitest';
import { agruparHistorial, autorDeCambio, describirCambio, etiquetaCampo, etiquetaTabla } from '../model/historial';

const base = { id: '10', fecha_utc: '2026-12-17 22:17:04', usuario_id: '28', usuario_nombre: 'Yssayana', app: 'Desktop', archivo: 'new_trips.php' };

describe('etiquetas', () => {
  it('nombra las tablas y columnas como las conoce la oficina', () => {
    expect(etiquetaTabla('trip_stages')).toBe('Etapa');
    expect(etiquetaCampo('comments')).toBe('Comentarios');
    expect(etiquetaCampo('millas_pcmiller')).toBe('Millas pcmiller');
  });
});

describe('describirCambio', () => {
  it('un cambio enumera cada campo con antes y después', () => {
    const c = { ...base, tabla: 'trip_stages', registro_id: '2514', operacion: 'U', antes: '{"comments": "arrive"}', despues: '{"comments": "bison"}' };
    expect(describirCambio(c, { raiz: 'trips' })).toMatchObject({
      titulo: 'Cambió Etapa #2514',
      campos: [{ campo: 'comments', etiqueta: 'Comentarios', antes: 'arrive', despues: 'bison' }],
    });
  });

  it('en el registro principal no repite el número', () => {
    const c = { ...base, tabla: 'gastos', registro_id: '2213', operacion: 'U', antes: '{"monto_total": "14.50"}', despues: '{"monto_total": "15.00"}' };
    expect(describirCambio(c, { raiz: 'gastos' }).titulo).toBe('Cambió Gasto');
  });

  it('poner deleted_at en el principal se lee como Eliminó', () => {
    const c = { ...base, tabla: 'gastos', registro_id: '2213', operacion: 'U', antes: '{"deleted_at": null}', despues: '{"deleted_at": "2026-12-18 10:00:00"}' };
    const d = describirCambio(c, { raiz: 'gastos' });
    expect(d.titulo).toBe('Eliminó Gasto');
    expect(d.campos[0]).toMatchObject({ etiqueta: 'Eliminado el', antes: 'vacío' });
  });

  it('un alta o un borrado muestran los datos no vacíos', () => {
    const alta = { ...base, tabla: 'diesel_tickets', registro_id: '9', operacion: 'I', antes: null, despues: '{"id": 9, "url_pdf": "Uploads/x.jpg", "fecha": null}' };
    expect(describirCambio(alta, { raiz: 'trips' })).toMatchObject({
      titulo: 'Creó Ticket de diesel #9',
      datos: [{ campo: 'id', valor: '9' }, { campo: 'url_pdf', etiqueta: 'Archivo', valor: 'Uploads/x.jpg' }],
    });
    const baja = { ...alta, operacion: 'D', antes: alta.despues, despues: null };
    expect(describirCambio(baja, { raiz: 'trips' }).titulo).toBe('Borró Ticket de diesel #9');
  });
});

describe('autorDeCambio', () => {
  it('dice quién, o si vino del celular o de un proceso', () => {
    expect(autorDeCambio(base)).toBe('Yssayana');
    expect(autorDeCambio({ usuario_nombre: null, app: 'Movil', archivo: 'x.php' })).toBe('Desde el celular');
    expect(autorDeCambio({ usuario_nombre: null, app: null, archivo: null })).toBe('Proceso del sistema');
  });
});

describe('agruparHistorial', () => {
  it('agrupa por día en hora de la oficina, del más nuevo al más viejo', () => {
    const cambios = [
      { ...base, id: '3', fecha_utc: '2026-12-18 05:00:00', tabla: 'trips', registro_id: '662', operacion: 'U', antes: '{"status":"In Transit"}', despues: '{"status":"Almost Over"}' },
      { ...base, id: '2', fecha_utc: '2026-12-17 22:17:04', tabla: 'trips', registro_id: '662', operacion: 'U', antes: '{"status":"Up Coming"}', despues: '{"status":"In Transit"}' },
    ];
    const grupos = agruparHistorial(cambios, { raiz: 'trips' });
    expect(grupos.map((g) => g.dia)).toEqual(['2026-12-17']);
    expect(grupos[0].entradas.map((e) => e.hora)).toEqual(['23:00', '16:17']);
  });
});
