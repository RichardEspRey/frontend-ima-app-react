import React, { useEffect, useRef, useState } from "react";
import { nuevaClaveEnvio } from '../../../shared/lib/claveEnvio';
import { notify } from '../../../shared/ui';
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid, TextField } from '../../../shared/ui/piezas';

/**
 * Alta de una caja que no es propia de IMA.
 *
 * @param {object} props Propiedades del componente.
 * @param {boolean} props.isOpen Si se muestra.
 * @param {Function} props.onClose Cierra la ventana.
 * @param {Function} props.onSave Recibe lo capturado al guardar.
 * @returns {object} El componente renderizado.
 */
const ModalCajaExterna = ({ isOpen, onClose, onSave }) => {
    const [noCaja, setNoCaja] = useState('');
    const [noVin, setNoVin] = useState('');
    const [modelo, setModelo] = useState('');
    const [anio, setAnio] = useState('');
    const [placas, setPlacas] = useState('');
    const [estado, setEstado] = useState('');
    const claveEnvio = useRef('');

    useEffect(() => {
        if (isOpen) claveEnvio.current = nuevaClaveEnvio();
    }, [isOpen]);

    const handleSave = () => {
        if (!noCaja.trim() || !noVin.trim()) {
            notify.aviso('El número de caja y el VIN son obligatorios.', 'Campos obligatorios');
            return;
        }
        onSave({ no_caja: noCaja, no_vin: noVin, modelo, anio, placas, estado, clave_envio: claveEnvio.current });
    };

    const campos = [
        { etiqueta: 'Número de caja', valor: noCaja, cambiar: setNoCaja, required: true },
        { etiqueta: 'Número de VIN', valor: noVin, cambiar: setNoVin, required: true },
        { etiqueta: 'Modelo', valor: modelo, cambiar: setModelo },
        { etiqueta: 'Año', valor: anio, cambiar: setAnio, type: 'number' },
        { etiqueta: 'Placas', valor: placas, cambiar: setPlacas },
        { etiqueta: 'Estado', valor: estado, cambiar: setEstado },
    ];

    return (
        <Dialog open={Boolean(isOpen)} onClose={onClose} maxWidth="sm" fullWidth aria-label="Registrar nueva caja externa">
            <DialogTitle>Registrar nueva caja externa</DialogTitle>
            <DialogContent>
                <Grid container spacing={2}>
                    {campos.map(({ etiqueta, valor, cambiar, ...resto }) => (
                        <Grid key={etiqueta} size={{ xs: 12, sm: 6 }}>
                            <TextField label={etiqueta} value={valor} onChange={(e) => cambiar(e.target.value)} size="small" fullWidth {...resto} />
                        </Grid>
                    ))}
                </Grid>
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose}>Cancelar</Button>
                <Button variant="contained" onClick={handleSave}>Guardar</Button>
            </DialogActions>
        </Dialog>
    );
}

export default ModalCajaExterna;
