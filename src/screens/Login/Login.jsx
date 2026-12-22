import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LockIcon } from '@phosphor-icons/react/dist/csr/Lock';
import { UserIcon } from '@phosphor-icons/react/dist/csr/User';
import Swal from 'sweetalert2';

import fondo from '../../assets/images/hero.jpg';
import logo from '../../assets/images/logo.png';
import logoBlanco from '../../assets/images/logo_white.png';
import { Button } from '../../components/ui/button';
import { CampoTexto } from '../../components/ui/campo';
import { useAuthStore } from '../../store/useAuthStore';
import { MENSAJE_CUENTA_DADA_DE_BAJA, cuentaDadaDeBaja } from '../../utils/bajaUsuarios';

const Login = () => {
  const apiHost = import.meta.env.VITE_API_HOST;
  const login = useAuthStore((state) => state.login);
  const navigate = useNavigate();

  const [usermail, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();

    if (!usermail || !password) {
      return Swal.fire({
        icon: 'warning', title: 'Campos incompletos', text: 'Por favor, ingresa tu usuario y contraseña.',
        confirmButtonColor: 'var(--accion)'
      });
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('op', 'new_login');
      formData.append('usermail', usermail);
      formData.append('password', password);

      const response = await fetch(`${apiHost}/Auth.php`, { method: 'POST', body: formData });
      const data = await response.json();

      if (cuentaDadaDeBaja(data)) {
        Swal.fire({
          icon: 'warning', title: 'Cuenta dada de baja', text: MENSAJE_CUENTA_DADA_DE_BAJA,
          confirmButtonColor: 'var(--accion)'
        });
      } else if (data.status === 'success') {
        await login(data.user.id, data.user.name, data.user.type, data.user.user);
        
        if (window?.electron?.checkForUpdates) window.electron.checkForUpdates();
        navigate('/home');
      } else {
        Swal.fire({
          icon: 'error', title: 'Acceso Denegado', text: data.message || 'Usuario o contraseña incorrectos.',
          confirmButtonColor: 'var(--accion)'
        });
      }
    } catch {
      Swal.fire({
        icon: 'error', title: 'Error de Red', text: 'No se pudo conectar con el servidor. Revisa tu conexión.',
        confirmButtonColor: 'var(--accion)'
      });
    }
    setLoading(false);
  };

  return (
    <div className="flex h-screen w-screen bg-surface">
      <div className="relative hidden flex-1 overflow-hidden bg-sidebar lg:block">
        <img src={fondo} alt="" className="absolute inset-0 size-full object-cover object-[62%_50%]" />
      </div>

      <main className="flex w-full flex-col justify-center px-8 sm:px-14 lg:w-[480px] lg:shrink-0">
        <div className="mx-auto w-full max-w-[352px]">
          <img src={logo} alt="IMA Express" className="mb-12 h-16 object-contain dark:hidden" />
          <img src={logoBlanco} alt="IMA Express" className="mb-12 hidden h-16 object-contain dark:block" />

          <h1 className="text-2xl font-semibold tracking-[-0.015em] text-fg">Bienvenido de nuevo</h1>
          <p className="mt-1.5 text-base text-fg-muted">Ingresa tus credenciales para acceder a la plataforma.</p>

          <form onSubmit={handleLogin} className="mt-8 flex flex-col gap-5">
            <CampoTexto
              etiqueta="Usuario" icono={UserIcon} autoComplete="username" autoFocus
              value={usermail} onChange={(e) => setUsername(e.target.value)} disabled={loading}
              claseControl="h-11 text-base pl-9"
            />
            <CampoTexto
              etiqueta="Contraseña" icono={LockIcon} type="password" autoComplete="current-password"
              value={password} onChange={(e) => setPassword(e.target.value)} disabled={loading}
              claseControl="h-11 text-base pl-9"
            />
            <Button type="submit" size="lg" cargando={loading} className="mt-2 w-full">
              {loading ? 'Entrando…' : 'Iniciar sesión'}
            </Button>
          </form>
        </div>
      </main>
    </div>
  );
};

export default Login;
