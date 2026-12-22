import { useState } from "react"
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "../../shared/ui/piezas"
import { Group as GroupIcon, PersonAdd as PersonAddIcon } from "../../shared/ui/iconos"

import { GESTOR_ACCESOS_DRIVERS, menuItemsConfig } from "../../config/menuConfig"
import { useConductoresActivos } from "../../entities/driver"
import { PERMISOS, useSesion } from "../../shared/auth"
import { useAuthStore } from "../../store/useAuthStore"
import { DataTable, PageHeader, notify, Pestanas } from "../../shared/ui"
import { DARK_BTN_SX, GHOST_BTN_SX, CELL_STRONG_SX, CHIP_SX } from "../../shared/ui/estilos"
import {
  TIPO_USUARIO_API,
  estaActivo,
  permisosMovilesPara,
  fechaDeBaja,
  useActualizarUsuario,
  useDarDeBaja,
  useReactivarUsuario,
  useCambiarPermisoUsuario,
  usePermisosUsuario,
  useUsuarios,
} from "../../entities/user"
import { EquiposDialog } from "../../features/access-manager/ui/EquiposDialog"
import { NuevoUsuarioDialog } from "../../features/access-manager/ui/NuevoUsuarioDialog"
import PermisosDrawer from "../../features/access-manager/ui/PermisosDrawer"
import { COLOR } from "../../shared/ui/tokens"

const PESTANAS_ACCESOS = [
  { id: "personal", etiqueta: "Personal", incluye: (u, esConductor) => estaActivo(u) && !esConductor(u) },
  { id: "conductores", etiqueta: "Operadores", incluye: (u, esConductor) => estaActivo(u) && esConductor(u) },
  { id: "bajas", etiqueta: "Dados de baja", incluye: (u) => !estaActivo(u) },
]

/**
 * Gestor de perfiles y accesos: usuarios, sus permisos y los equipos.
 *
 * La pantalla solo compone y decide qué diálogo está abierto. Cada caso de uso
 * —alta de usuario, equipos, permisos— vive en `features/access-manager`, y los
 * datos en `entities/user` y `entities/team`.
 *
 * La ven completa los roles totales. Quien tiene `gestor_accesos_drivers` entra
 * solo a la pestaña de Operadores: los da de alta, edita sus datos y sus
 * permisos del móvil, sin ver al personal ni los equipos. Es una comprobación de
 * experiencia, no de seguridad: la autorización real vive en el servidor, y hoy
 * la API no autentica.
 *
 * Un Admin da de baja a quien ya no trabaja en IMA desde el panel del usuario
 * (`ZonaDeBaja`). Una sola barra separa Personal, Operadores y Dados de baja;
 * la última junta a todos y cambia sus columnas a fecha, quién y motivo.
 *
 * @returns {object} La pantalla.
 */
export default function AccesosPage() {
  const { esTotal, usuario, can } = useSesion()
  const soloDrivers = !esTotal && can(PERMISOS.GESTOR_ACCESOS_DRIVERS)
  const refrescarPermisosPropios = useAuthStore((estado) => estado.fetchPermissions)
  const { data: usuarios = [], isLoading, isError, error } = useUsuarios()
  const { data: activeDrivers = [] } = useConductoresActivos()

  const [pestana, setPestana] = useState(null)
  const [busqueda, setBusqueda] = useState("")
  const [usuarioEnEdicion, setUsuarioEnEdicion] = useState(null)
  const [nuevoAbierto, setNuevoAbierto] = useState(false)
  const [equiposAbierto, setEquiposAbierto] = useState(false)

  const { data: permisos, isLoading: cargandoPermisos } = usePermisosUsuario(usuarioEnEdicion?.id)
  const cambiarPermiso = useCambiarPermisoUsuario()
  const actualizar = useActualizarUsuario()
  const bajar = useDarDeBaja()
  const reactivar = useReactivarUsuario()

  if (!esTotal && !soloDrivers) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4 }}>
        <Alert severity="error">
          Acceso denegado. No tienes permiso para ver esta sección.
        </Alert>
      </Container>
    )
  }

  const alCambiarPermiso = async (userId, featureId, plataforma, concedido) => {
    const permiso = (permisos?.movil ?? []).find((p) => p.feature_id === featureId)
    const esMovil = plataforma !== "Desktop"
    if (esMovil && concedido && permiso && permisosMovilesPara([permiso], usuarioEnEdicion?.type).length === 0) {
      return notify.aviso(
        usuarioEnEdicion?.type === TIPO_USUARIO_API.DRIVER
          ? "A los Drivers solo se les da Mis viajes y Mis pagos."
          : "Mis viajes y Mis pagos son solo para Drivers.",
      )
    }
    try {
      await cambiarPermiso.mutateAsync({ userId, featureId, concedido })
      if (String(userId) === String(usuario?.id)) await refrescarPermisosPropios(userId)
    } catch (e) {
      notify.error(e, "No se pudo cambiar el permiso")
    }
  }

  const alGuardarUsuario = async (userId, datos) => {
    if (soloDrivers && datos.type !== TIPO_USUARIO_API.DRIVER) {
      return notify.aviso("Solo puedes administrar accesos de operadores.")
    }
    try {
      await actualizar.mutateAsync({ userId, datos })
      notify.exito("Usuario actualizado")
      setUsuarioEnEdicion(null)
    } catch (e) {
      notify.error(e, "No se pudo actualizar el usuario")
    }
  }

  const alDarDeBaja = async (userId, motivo) => {
    try {
      await bajar.mutateAsync({ userId, motivo })
      notify.exito("Usuario dado de baja")
      setUsuarioEnEdicion(null)
      return true
    } catch (e) {
      notify.error(e, "No se pudo dar de baja")
      return false
    }
  }

  const alReactivar = async (userId) => {
    try {
      await reactivar.mutateAsync(userId)
      notify.exito("Cuenta reactivada")
      setUsuarioEnEdicion(null)
      return true
    } catch (e) {
      notify.error(e, "No se pudo reactivar")
      return false
    }
  }

  const esConductor = (usuario) => usuario.type === TIPO_USUARIO_API.DRIVER
  const misUsuarios = soloDrivers ? usuarios.filter(esConductor) : usuarios
  const pestanas = PESTANAS_ACCESOS.filter((p) => !(soloDrivers && p.id === "personal"))
  const activa = pestanas.find((p) => p.id === pestana) ?? pestanas[0]
  const verBajas = activa.id === "bajas"
  const deLaPestana = misUsuarios.filter((u) => activa.incluye(u, esConductor))
  const texto = busqueda.trim().toLowerCase()
  const visibles = texto
    ? deLaPestana.filter((u) => `${u.name} ${u.user} ${u.baja_motivo ?? ""}`.toLowerCase().includes(texto))
    : deLaPestana

  const columnas = [
    { id: "name", label: "Nombre", ordenable: true, sx: CELL_STRONG_SX },
    { id: "user", label: "Usuario", ordenable: true },
    {
      id: "rol",
      label: "Rol",
      ordenable: true,
      valor: (u) => u.rolVisible,
      render: (u) => <Chip label={u.rolVisible} size="small" variant="outlined" sx={CHIP_SX} />,
    },
    ...(verBajas
      ? [
          {
            id: "baja_fecha",
            label: "Dado de baja",
            ordenable: true,
            render: (u) => (
              <Box>
                <Typography variant="body2" fontWeight={600} color={COLOR.TEXTO_SUAVE}>
                  {fechaDeBaja(u.baja_fecha) || "Sin fecha"}
                </Typography>
                {u.baja_por_nombre ? (
                  <Typography variant="caption" color={COLOR.APAGADO}>por {u.baja_por_nombre}</Typography>
                ) : null}
              </Box>
            ),
          },
          {
            id: "baja_motivo",
            label: "Motivo",
            render: (u) => (
              <Tooltip title={u.baja_motivo || ""} arrow placement="top-start">
                <Typography variant="body2" noWrap sx={{ maxWidth: 320, color: u.baja_motivo ? COLOR.TEXTO_SUAVE : COLOR.APAGADO }}>
                  {u.baja_motivo || "Sin motivo"}
                </Typography>
              </Tooltip>
            ),
          },
        ]
      : [
          {
            id: "active",
            label: "Estado",
            render: () => (
              <Stack direction="row" spacing={1} alignItems="center">
                <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: COLOR.EXITO_SOLIDO }} />
                <Typography variant="body2" color={COLOR.TEXTO_SUAVE}>Activo</Typography>
              </Stack>
            ),
          },
        ]),
    {
      id: "acciones",
      label: "",
      align: "right",
      render: (u) => (
        <Button
          size="small"
          onClick={() => (soloDrivers && !esConductor(u) ? null : setUsuarioEnEdicion(u))}
          sx={GHOST_BTN_SX}
        >
          Gestionar accesos
        </Button>
      ),
    },
  ]

  return (
    <Container maxWidth="xl" sx={{ py: 4, pb: 10 }}>
      <PageHeader
        seccion="Administración"
        titulo="Gestor de Perfiles y Accesos"
        descripcion={
          soloDrivers
            ? "Da de alta a los operadores y decide qué pueden usar en la app móvil."
            : "Usuarios, permisos por plataforma y equipos de trabajo."
        }
        acciones={
          <>
            {soloDrivers ? null : (
              <Button
                variant="outlined"
                startIcon={<GroupIcon />}
                onClick={() => setEquiposAbierto(true)}
                sx={GHOST_BTN_SX}
              >
                Gestor de equipos
              </Button>
            )}
            <Button
              variant="contained"
              startIcon={<PersonAddIcon />}
              onClick={() => setNuevoAbierto(true)}
              sx={DARK_BTN_SX}
            >
              {soloDrivers ? "Nuevo operador" : "Nuevo usuario"}
            </Button>
          </>
        }
      />

      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2, flexWrap: "wrap" }}>
        <Pestanas
          valor={activa.id}
          onChange={setPestana}
          pestanas={pestanas.map((p) => ({
            id: p.id,
            etiqueta: `${p.etiqueta} (${misUsuarios.filter((u) => p.incluye(u, esConductor)).length})`,
          }))}
        />

        <TextField
          placeholder={verBajas ? "Buscar por nombre o motivo…" : "Buscar por nombre o usuario…"}
          value={busqueda}
          onChange={(evento) => setBusqueda(evento.target.value)}
          size="small"
          sx={{ minWidth: 260, mb: 3 }}
        />
      </Box>

      {soloDrivers ? (
        <Alert severity="info" sx={{ mb: 3, borderRadius: 2 }}>
          Tienes acceso al gestor solo para los operadores: puedes darlos de alta, editar sus
          datos y sus permisos del móvil.
        </Alert>
      ) : null}

      <DataTable
        filas={visibles}
        columnas={columnas}
        cargando={isLoading}
        error={isError ? error.message : null}
        vacio={
          busqueda
            ? "Nadie coincide con la búsqueda."
            : verBajas ? "Nadie está dado de baja." : "No hay usuarios registrados."
        }
        porPagina={10}
      />

      <PermisosDrawer
        open={Boolean(usuarioEnEdicion)}
        handleClose={() => setUsuarioEnEdicion(null)}
        user={usuarioEnEdicion}
        featuresDesktop={permisos?.escritorio ?? []}
        featuresMobile={permisos?.movil ?? []}
        featuresLoading={cargandoPermisos}
        onToggleFeature={alCambiarPermiso}
        onUpdateUser={alGuardarUsuario}
        sectionsToManage={esTotal ? [...menuItemsConfig, GESTOR_ACCESOS_DRIVERS] : menuItemsConfig}
        soloDrivers={soloDrivers}
        actor={usuario}
        usuarios={usuarios}
        onDarDeBaja={alDarDeBaja}
        onReactivar={alReactivar}
      />

      <NuevoUsuarioDialog
        abierto={nuevoAbierto}
        onCerrar={() => setNuevoAbierto(false)}
        conductores={activeDrivers}
        soloDrivers={soloDrivers}
      />

      {soloDrivers ? null : (
        <EquiposDialog abierto={equiposAbierto} onCerrar={() => setEquiposAbierto(false)} />
      )}
    </Container>
  )
}
