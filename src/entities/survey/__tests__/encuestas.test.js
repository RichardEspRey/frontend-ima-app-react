import { describe, it, expect } from 'vitest';
import {
  RESULTADO_ENCUESTA, encuestasQuePuedeResponder, resultadoSinDialogo, generaPendientes,
  elegirValor, valorElegido, cambiarComentario, comentarioDe, faltantes, armarEnvios,
  fechaUtcLocal, indicePorSujeto, encuestaParaPendiente, operadoresParaFiltro, etiquetaNivel, ejesParaRadar,
} from '../model/encuestas';

const encuesta = {
  id: 1,
  nombre: 'Antes del viaje',
  puede_responder: true,
  preguntas: [{ id: 10, texto: 'P1' }, { id: 11, texto: 'P2' }],
  opciones: [{ id: 100, valor: 1 }, { id: 104, valor: 5 }],
  sujetos: [{ id: 7, nombre: 'Juan' }, { id: 8, nombre: 'Pedro' }],
};

describe('qué hacer con lo que devuelve paraEvento', () => {
  it('solo abre el formulario con las que la persona puede responder', () => {
    expect(encuestasQuePuedeResponder([encuesta, { ...encuesta, id: 2, puede_responder: false }])).toEqual([encuesta]);
    expect(encuestasQuePuedeResponder([{ ...encuesta, sujetos: [] }])).toEqual([]);
  });

  it('si hay encuestas pero no le tocan, quedan pendientes', () => {
    expect(resultadoSinDialogo([{ ...encuesta, puede_responder: false }])).toBe(RESULTADO_ENCUESTA.PENDIENTE);
    expect(resultadoSinDialogo([])).toBe(RESULTADO_ENCUESTA.SIN_ENCUESTA);
  });

  it('una encuesta que no genera pendientes (Antes del viaje) no se anuncia como pendiente', () => {
    expect(resultadoSinDialogo([{ ...encuesta, puede_responder: false, genera_pendientes: false }])).toBe(RESULTADO_ENCUESTA.SIN_ENCUESTA);
    expect(generaPendientes({ genera_pendientes: false })).toBe(false);
    expect(generaPendientes({})).toBe(true);
  });
});

describe('estado del formulario', () => {
  it('guarda la opción por encuesta, conductor y pregunta sin mezclar conductores', () => {
    let estado = {};
    estado = elegirValor(estado, 1, 7, 10, 104);
    estado = elegirValor(estado, 1, 8, 10, 100);
    expect(valorElegido(estado, 1, 7, 10)).toBe(104);
    expect(valorElegido(estado, 1, 8, 10)).toBe(100);
    expect(valorElegido(estado, 1, 7, 11)).toBeNull();
  });

  it('cuenta lo que falta contestar entre todos los conductores', () => {
    let estado = {};
    expect(faltantes([encuesta], estado)).toBe(4);
    estado = elegirValor(estado, 1, 7, 10, 104);
    estado = elegirValor(estado, 1, 7, 11, 104);
    expect(faltantes([encuesta], estado)).toBe(2);
  });

  it('arma un envío por conductor con todas sus respuestas y el comentario limpio', () => {
    let estado = {};
    estado = elegirValor(estado, 1, 7, 10, 104);
    estado = elegirValor(estado, 1, 7, 11, 100);
    estado = cambiarComentario(estado, 1, 7, '  llegó temprano ');
    expect(comentarioDe(estado, 1, 7)).toBe('  llegó temprano ');
    expect(armarEnvios(encuesta, estado)[0]).toEqual({ sujeto_id: 7, valores: { 10: 104, 11: 100 }, comentario: 'llegó temprano' });
    expect(armarEnvios(encuesta, estado)[1].comentario).toBe('');
  });
});

describe('indicePorSujeto', () => {
  it('indexa por conductor', () => {
    expect(indicePorSujeto([{ sujeto_id: '7', promedio: 4 }]).get(7).promedio).toBe(4);
  });
});

describe('fechaUtcLocal', () => {
  it('pasa la hora UTC del servidor a hora de Monterrey', () => {
    expect(fechaUtcLocal('2026-12-07 18:30:00')).toMatch(/12:30/);
    expect(fechaUtcLocal(null)).toBe('—');
  });
});

describe('encuestaParaPendiente', () => {
  it('arma la encuesta del catálogo para un solo conductor pendiente', () => {
    const catalogo = [{ id: 1, nombre: 'Antes', preguntas: encuesta.preguntas, opciones: encuesta.opciones }];
    const armada = encuestaParaPendiente(catalogo, { encuesta_id: 1, sujeto_id: 9, sujeto: 'Luis', puede_responder: true });
    expect(armada.sujetos).toEqual([{ id: 9, nombre: 'Luis' }]);
    expect(armada.puede_responder).toBe(true);
    expect(encuestaParaPendiente(catalogo, { encuesta_id: 99 })).toBeNull();
  });
});

describe('radar', () => {
  it('nombra el nivel más cercano', () => {
    expect(etiquetaNivel(4.6)).toBe('Muy bien');
    expect(etiquetaNivel(3.2)).toBe('Regular');
    expect(etiquetaNivel(1)).toBe('Muy malo');
    expect(etiquetaNivel(null)).toBe('—');
  });

  it('pasa los ejes del servidor a la forma de la gráfica', () => {
    expect(ejesParaRadar([{ categoria_id: 2, categoria: 'Puntualidad', promedio: 4.5 }]))
      .toEqual([{ clave: 2, etiqueta: 'Puntualidad', valor: 4.5 }]);
  });
});

describe('operadores del filtro de respondidas', () => {
  it('pone primero a los activos por nombre y marca las bajas al final', () => {
    expect(operadoresParaFiltro([
      { driver_id: '5', nombre: 'Ana', estado: 'Baja' },
      { driver_id: '31', nombre: 'Cesar ', estado: 'Activo' },
      { driver_id: 8, nombre: 'Alberto', estado: null },
    ])).toEqual([
      { sujeto_id: 8, sujeto: 'Alberto', baja: false },
      { sujeto_id: 31, sujeto: 'Cesar', baja: false },
      { sujeto_id: 5, sujeto: 'Ana (baja)', baja: true },
    ]);
  });

  it('no falla sin lista ni sin nombre', () => {
    expect(operadoresParaFiltro()).toEqual([]);
    expect(operadoresParaFiltro([{ driver_id: 4 }])[0].sujeto).toBe('#4');
  });
});
