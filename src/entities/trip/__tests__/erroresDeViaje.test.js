import { describe, expect, it } from 'vitest';
import { erroresDeViaje } from '../model/erroresDeViaje';

const llena = { stageType: 'normalTrip', company_id: 1, destination: 'Laredo', warehouse_destination_id: 2 };
const vacia = { stageType: 'emptyMileage', origin: '', destination: '' };
const datos = { driver_id: 1, truck_id: 2 };

describe('erroresDeViaje', () => {
  it('marca lo que falta en la etapa que lo tiene mal', () => {
    const { etapas, total } = erroresDeViaje({ datos, etapas: [llena, { ...llena, company_id: null, destination: '' }] }, { carga: true });
    expect(total).toBe(2);
    expect(etapas[0].company_id).toBeNull();
    expect(etapas[1].company_id).toBe('Elige la compañía.');
  });

  it('solo el cruce exige la ruta de una etapa vacía', () => {
    expect(erroresDeViaje({ datos, etapas: [vacia] }, { carga: true }).total).toBe(0);
    expect(erroresDeViaje({ datos, etapas: [vacia] }, { carga: true, rutaEnVacio: true }).total).toBe(2);
  });

  it('al editar pide operador y camión, no la compañía', () => {
    const { campos, total } = erroresDeViaje({ datos: { driver_id: '', truck_id: '' }, etapas: [{ ...llena, company_id: null }] }, { recursos: true });
    expect(total).toBe(2);
    expect(campos.truck_id).toBe('Elige el camión.');
  });

  it('las millas mal escritas se marcan siempre, y vacías no', () => {
    expect(erroresDeViaje({ datos, etapas: [{ ...llena, millas_pcmiller: '1,250.5', rate_tarifa: null }] }).total).toBe(0);
    expect(erroresDeViaje({ datos, etapas: [{ ...llena, millas_pcmiller: '1250,5' }] }).etapas[0].millas_pcmiller).toContain('punto');
  });
});
