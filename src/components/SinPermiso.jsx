import { useNavigate } from 'react-router-dom';
import { Button } from './ui/button';

const SinPermiso = () => {
  const navigate = useNavigate();
  return (
    <div role="alert" className="flex flex-col items-center px-6 py-20 text-center">
      <h1 className="text-lg font-semibold text-fg">No tienes acceso a esta pantalla</h1>
      <p className="mt-1 max-w-md text-sm text-fg-subtle">
        Si la necesitas para tu trabajo, pide el permiso a un administrador.
      </p>
      <Button className="mt-5" variant="contorno" onClick={() => navigate('/home')}>Ir a Inicio</Button>
    </div>
  );
};

export default SinPermiso;
