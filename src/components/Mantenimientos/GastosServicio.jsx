import { Button, Stack, Typography } from '@/components/ui/piezas';
import { Add as AddIcon } from '../ui/iconos';

import GastoServicio from './GastoServicio';
import { hoy } from '../../services/mantenimiento';
import { nuevaClaveEnvio } from '../../utils/claveEnvio';
import { SECTION_LABEL_SX } from '../../styles/estilosTabla';
import { ListaViva } from '@/components/ui/listaViva';
import { useLlaves } from '@/hooks/useLlaves';

const gastoEnBlanco = () => ({
    clave: nuevaClaveEnvio(),
    pais: '',
    fecha_ticket: hoy(),
    fecha_gasto: hoy(),
    cantidad_original: '',
    tipo_cambio: '',
    factura: null,
    ticket: null,
    conceptos: [{ categoria: '', descripcion: '', precio_unitario: '', cantidad: 1 }],
});

const GastosServicio = ({ gastos, categorias, onCambiar, etiqueta = 'Gastos', vacio }) => {
    const llaves = useLlaves(gastos.length);
    const quitar = (i) => {
        llaves.quitar(i);
        onCambiar(gastos.filter((_, j) => j !== i));
    };

    return (
        <>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                <Typography variant="overline" sx={SECTION_LABEL_SX}>
                    {etiqueta} {gastos.length > 0 && `(${gastos.length})`}
                </Typography>
                <Button
                    size="small"
                    startIcon={<AddIcon />}
                    onClick={() => onCambiar([...gastos, gastoEnBlanco()])}
                    sx={{ textTransform: 'none' }}
                >
                    Agregar gasto
                </Button>
            </Stack>

            {gastos.length === 0 && vacio && (
                <Typography variant="body2" sx={{ fontStyle: 'italic', color: 'var(--fg-subtle)', mb: 1 }}>
                    {vacio}
                </Typography>
            )}

            <ListaViva>
                {gastos.map((gasto, i) => (
                    <GastoServicio
                        key={llaves.llave(i)}
                        gasto={gasto}
                        indice={i}
                        categorias={categorias}
                        onCambiar={(actualizado) => onCambiar(gastos.map((g, j) => (j === i ? actualizado : g)))}
                        onEliminar={() => quitar(i)}
                    />
                ))}
            </ListaViva>
        </>
    );
};

export default GastosServicio;
