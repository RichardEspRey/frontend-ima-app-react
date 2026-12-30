import { useState } from 'react';
import { ArrowsClockwiseIcon } from '@phosphor-icons/react/dist/csr/ArrowsClockwise';
import { Button } from './ui/button';

const BotonActualizar = ({ onActualizar, etiqueta = 'Actualizar' }) => {
    const [actualizando, setActualizando] = useState(false);

    const actualizar = async () => {
        setActualizando(true);
        try {
            await onActualizar();
        } finally {
            setActualizando(false);
        }
    };

    return (
        <Button variant="contorno" onClick={actualizar} cargando={actualizando}>
            {!actualizando && <ArrowsClockwiseIcon />}
            {actualizando ? 'Actualizando…' : etiqueta}
        </Button>
    );
};

export default BotonActualizar;
