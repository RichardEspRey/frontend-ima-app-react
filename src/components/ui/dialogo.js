import SweetAlert from 'sweetalert2';

const Swal = SweetAlert.mixin({
  confirmButtonText: 'Aceptar',
  cancelButtonText: 'Cancelar',
  confirmButtonColor: 'var(--accion)',
  reverseButtons: true,
});

export default Swal;
