import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { LockIcon } from "@phosphor-icons/react/dist/csr/Lock"
import { UserIcon } from "@phosphor-icons/react/dist/csr/User"

import fondo from "../../assets/images/hero.jpg"
import logo from "../../assets/images/logo.png"
import logoBlanco from "../../assets/images/logo_white.png"
import { iniciarSesion, validarCredenciales } from "../../entities/session"
import { notify } from "../../shared/ui"
import { Boton } from "../../shared/ui/controles/boton"
import { CampoTexto } from "../../shared/ui/controles/campo"
import { useAuthStore } from "../../store/useAuthStore"

/**
 * La puerta de entrada a la aplicación.
 *
 * Al entrar se piden los permisos de la persona —de eso se encarga el store— y,
 * si corre dentro de Electron, se dispara la comprobación de actualizaciones:
 * es el único momento en que se sabe que hay alguien delante de la pantalla.
 *
 * @returns {object} La pantalla renderizada.
 */
export default function LoginPage() {
  const navigate = useNavigate()
  const login = useAuthStore((estado) => estado.login)

  const [usuario, setUsuario] = useState("")
  const [contrasena, setContrasena] = useState("")
  const [entrando, setEntrando] = useState(false)

  const entrar = async (evento) => {
    evento.preventDefault()

    const falta = validarCredenciales({ usuario, contrasena })
    if (falta) return notify.aviso(falta, "Campos incompletos")

    setEntrando(true)
    try {
      const persona = await iniciarSesion({ usuario, contrasena })
      await login(persona.id, persona.name, persona.type, persona.user)

      window?.electron?.checkForUpdates?.()
      navigate("/home")
    } catch (fallo) {
      notify.error(fallo, "Acceso denegado")
    } finally {
      setEntrando(false)
    }
  }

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

          <form onSubmit={entrar} className="mt-8 flex flex-col gap-5">
            <CampoTexto
              etiqueta="Usuario"
              icono={UserIcon}
              autoComplete="username"
              autoFocus
              value={usuario}
              onChange={(e) => setUsuario(e.target.value)}
              disabled={entrando}
              claseControl="h-11 text-base pl-9"
            />
            <CampoTexto
              etiqueta="Contraseña"
              icono={LockIcon}
              type="password"
              autoComplete="current-password"
              value={contrasena}
              onChange={(e) => setContrasena(e.target.value)}
              disabled={entrando}
              claseControl="h-11 text-base pl-9"
            />
            <Boton type="submit" size="lg" cargando={entrando} className="mt-2 w-full">
              {entrando ? "Entrando…" : "Iniciar sesión"}
            </Boton>
          </form>
        </div>
      </main>
    </div>
  )
}
