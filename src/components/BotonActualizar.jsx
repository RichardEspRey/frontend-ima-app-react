import { useState } from 'react';
import { ArrowsClockwiseIcon } from '@phosphor-icons/react/dist/csr/ArrowsClockwise';
import { Button } from './ui/button';

const BotonActualizar = ({ onActualizar, etiqueta = 'Actualizar', ocupado = false }) => {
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
        <Button variant="contorno" onClick={actualizar} cargando={actualizando || ocupado} textoCargando="Actualizando…">
            <ArrowsClockwiseIcon />
            {etiqueta}
        </Button>
    );
};

export default BotonActualizar;
