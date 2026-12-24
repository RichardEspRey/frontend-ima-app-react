import { ArrowLeftIcon } from '@phosphor-icons/react/dist/csr/ArrowLeft';
import { FloppyDiskIcon } from '@phosphor-icons/react/dist/csr/FloppyDisk';
import { Button } from '@/components/ui/button';
import { AvisoFaltan } from '@/components/ui/campoValidado';
import { StatusIndicator } from '../TripStatusIndicator';

const EditTripHeader = ({ formData, tripId, handleSaveChanges, navigate, guardando = false, faltan = 0 }) => {
    const caja = formData.caja_no_caja || formData.caja_externa_no_caja;
    const datos = [
        formData.driver_nombre || 'Sin conductor asignado',
        formData.truck_unidad && `Unidad ${formData.truck_unidad}`,
        caja && `Caja ${caja}`,
    ].filter(Boolean);

    return (
        <header className="sticky -top-5 z-[100] -mx-4 -mt-5 mb-5 flex items-center justify-between gap-6 border-b border-line bg-surface px-4 py-3 lg:-top-6 lg:-mx-7 lg:-mt-6 lg:mb-6 lg:px-7">
            <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                    <h1 className="m-0 truncate text-lg leading-6 font-semibold text-fg">Viaje {formData.trip_number || tripId}</h1>
                    {formData.status && <StatusIndicator status={formData.status} />}
                </div>
                <p className="m-0 mt-0.5 truncate text-[13px] leading-5 text-fg-muted">{datos.join(' · ')}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
                <AvisoFaltan total={faltan} />
                <Button variant="discreto" onClick={() => navigate(-1)}>
                    <ArrowLeftIcon />Cancelar
                </Button>
                <Button onClick={handleSaveChanges} disabled={guardando || formData.status === 'Completed'}>
                    <FloppyDiskIcon />{guardando ? 'Guardando…' : 'Guardar'}
                </Button>
            </div>
        </header>
    );
};

export default EditTripHeader;
