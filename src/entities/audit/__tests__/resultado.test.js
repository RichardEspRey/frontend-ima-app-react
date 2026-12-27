import { describe, it, expect } from 'vitest';
import { accionDeFila } from '../model/bitacora';
import { RESULTADO, SIGNIFICADO, explicarResultado, resultadoDe, textoDeDato } from '../model/resultado';

const falla = (archivo, op, mensaje) => ({ archivo, op, mensaje, resultado: 'error' });

describe('resultado de la bitácora', () => {
  it('distingue un error de lo que el servidor reporta mal', () => {
    expect(resultadoDe({ resultado: 'success' })).toBe(RESULTADO.CORRECTO);
    expect(resultadoDe({ resultado: null })).toBe(RESULTADO.SIN_DATO);
    expect(resultadoDe(falla('Auth.php', 'save_push_token', 'Usuario o contraseña incorrectos'))).toBe(RESULTADO.SIN_PROBLEMA);
    expect(resultadoDe(falla('Auth.php', 'new_login', 'Usuario o contraseña incorrectos'))).toBe(RESULTADO.ERROR);
    expect(resultadoDe(falla('Auth.php', 'save_push_token', 'SQLSTATE[HY000]'))).toBe(RESULTADO.ERROR);
  });

  it('dice qué faltó y en qué etapa', () => {
    const fila = falla('new_trips.php', 'Update', 'Datos incompletos para la etapa #2. Revisa los campos obligatorios: origin, destination, warehouse_destination_id');
    expect(explicarResultado(fila).motivo).toBe('Faltaron datos en la etapa 2: origen, destino y bodega de destino.');
  });

  it.each([
    ['save_expense.php', 'Alta', 'verificarArticuloExistente(): Argument #3 ($idSubcategoria) must be of type int, null given, called in x', /subcategoría/],
    ['save_expense.php', 'updateExpense', 'SQLSTATE[23000]: Integrity constraint violation: 1451 Cannot delete or update a parent row', /otro registro/],
    ['Mobile.php', 'send_push', 'No se encontró push_token para el conductor id=35.', /teléfono no está registrado/],
    ['new_trips.php', 'Update', 'Para la etapa de millaje #1, el valor de las millas es obligatorio.', /millas de la etapa 1/],
    ['encuestas.php', 'pendientes', 'No tienes permiso para ver las encuestas.', /no tiene permiso/],
    ['features.php', 'mi_perfil', 'Operación no reconocida', /servidor no conoce/],
    ['formularios.php', 'I_diesel', 'Error', /carga de diesel/],
    ['trucks.php', 'Alta', 'SQLSTATE[42S22]: Column not found', /Falló el sistema/],
  ])('explica %s %s', (archivo, op, mensaje, motivo) => {
    expect(explicarResultado(falla(archivo, op, mensaje)).motivo).toMatch(motivo);
    expect(explicarResultado(falla(archivo, op, mensaje)).consejo).toBeTruthy();
  });

  it('deja el mensaje del servidor cuando ya se entiende y nunca se queda sin texto', () => {
    expect(explicarResultado(falla('features.php', 'dar_de_baja', 'Escribe el motivo de la baja.')).motivo).toBe('Escribe el motivo de la baja.');
    expect(explicarResultado(falla('x.php', 'y', null)).motivo).toMatch(/no dijo por qué/);
    expect(explicarResultado({ resultado: 'success' })).toBeNull();
  });

  it('quien no pudo entrar no aparece como que inició sesión', () => {
    expect(accionDeFila({ archivo: 'Auth.php', op: 'new_login', resultado: 'error' })).toBe('Intentó iniciar sesión');
    expect(accionDeFila({ archivo: 'Auth.php', op: 'new_login', resultado: 'success' })).toBe('Inició sesión');
  });

  it('explica todos los resultados y lee los archivos', () => {
    expect(SIGNIFICADO.map((s) => s.valor).sort()).toEqual(Object.values(RESULTADO).sort());
    expect(textoDeDato('_archivos', '[{"campo":"foto","nombre":"a.jpg","bytes":204800}]')).toBe('a.jpg (200 KB)');
    expect(textoDeDato('monto', '10')).toBe('10');
  });
});
