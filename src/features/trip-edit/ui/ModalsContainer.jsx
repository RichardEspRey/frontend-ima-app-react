import ModalArchivo from '../../../shared/ui/ModalArchivo';
import { TIPOS_DOCUMENTO_VIAJE, nombreDocumento } from '../../../entities/trip';
import { ModalCajaExterna } from '../../../entities/trailer';

/**
 * Las ventanas de la edición: subir un archivo y dar de alta una caja externa.
 *
 * @param {object} props Propiedades del componente.
 * @param {boolean} props.modalAbierto Si la ventana de archivo se muestra.
 * @param {Function} props.setModalAbierto Abre o cierra la ventana de archivo.
 * @param {Function} props.setModalTarget Cambia a qué documento corresponde.
 * @param {Function} props.handleGuardarDocumento Recibe el archivo elegido.
 * @param {object} props.modalTarget A qué documento corresponde.
 * @param {Function} props.getCurrentDocValueForModal Da el documento actual.
 * @param {boolean} props.mostrarFechaVencimientoModal Si pide vencimiento.
 * @param {boolean} props.isModalCajaExternaOpen Si el alta de caja se muestra.
 * @param {Function} props.setIsModalCajaExternaOpen Abre o cierra el alta de caja externa.
 * @param {Function} props.handleSaveExternalCaja Guarda la caja externa.
 * @returns {object} El componente renderizado.
 */
const ModalsContainer = ({
    modalAbierto, setModalAbierto, setModalTarget, handleGuardarDocumento, modalTarget, 
    getCurrentDocValueForModal, mostrarFechaVencimientoModal, isModalCajaExternaOpen, 
    setIsModalCajaExternaOpen, handleSaveExternalCaja
}) => {
    return (
        <>
            {modalAbierto && (
                <ModalArchivo
                    isOpen={modalAbierto}
                    onClose={() => { setModalAbierto(false); setModalTarget({ stageIndex: null, docType: null, stopIndex: null }); }}
                    onSave={handleGuardarDocumento}
                    title={nombreDocumento(modalTarget.docType)}
                    valorActual={getCurrentDocValueForModal()}
                    mostrarFechaVencimiento={mostrarFechaVencimientoModal}
                    accept={TIPOS_DOCUMENTO_VIAJE}
                />
            )}
            {isModalCajaExternaOpen && (
                <ModalCajaExterna
                    isOpen={isModalCajaExternaOpen}
                    onClose={() => setIsModalCajaExternaOpen(false)}
                    onSave={handleSaveExternalCaja}
                />
            )}
        </>
    );
};

export default ModalsContainer;