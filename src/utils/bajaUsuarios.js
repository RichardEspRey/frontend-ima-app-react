export const MINIMO_MOTIVO = 3;
export const CODIGO_CUENTA_DADA_DE_BAJA = 'cuenta_dada_de_baja';
export const MENSAJE_CUENTA_DADA_DE_BAJA = 'Tu cuenta está dada de baja. Si crees que es un error, habla con un administrador.';

export const ESTADOS_USUARIO = [
  { id: 'activos', etiqueta: 'Activos' },
  { id: 'bajas', etiqueta: 'Dados de baja' },
];

export const estaActivo = (usuario) => {
  const valor = usuario?.active;
  return !(valor === 0 || valor === '0' || valor === false);
};

export const esAdmin = (usuario) =>
  String(usuario?.type ?? usuario?.tipo_usuario ?? '').trim().toLowerCase() === 'admin';

export const separarPorEstado = (usuarios = []) => ({
  activos: usuarios.filter(estaActivo),
  bajas: usuarios.filter((u) => !estaActivo(u)),
});

export const motivoParaNoDarDeBaja = (actor, objetivo, usuarios = []) => {
  if (!actor?.id) return 'No se sabe quién hace la baja. Cierra sesión y vuelve a entrar.';
  if (!esAdmin(actor)) return 'Solo un Admin puede dar de baja usuarios.';
  if (!objetivo) return 'El usuario no existe.';
  if (String(actor.id) === String(objetivo.id)) return 'No puedes darte de baja a ti mismo.';
  if (!estaActivo(objetivo)) return 'Ese usuario ya estaba dado de baja.';
  if (esAdmin(objetivo) && usuarios.filter((u) => esAdmin(u) && estaActivo(u)).length <= 1) {
    return 'Es el último Admin activo; da de alta otro Admin antes.';
  }
  return null;
};

export const motivoParaNoReactivar = (actor, objetivo) => {
  if (!actor?.id) return 'No se sabe quién hace el cambio. Cierra sesión y vuelve a entrar.';
  if (!esAdmin(actor)) return 'Solo un Admin puede reactivar usuarios.';
  if (!objetivo) return 'El usuario no existe.';
  if (estaActivo(objetivo)) return 'Ese usuario ya está activo.';
  return null;
};

export const motivoValido = (motivo) => String(motivo ?? '').trim().length >= MINIMO_MOTIVO;

const FECHA_MYSQL = /^(\d{4})-(\d{2})-(\d{2})/;

export const fechaDeBaja = (valor) => {
  const partes = String(valor ?? '').match(FECHA_MYSQL);
  if (!partes) return '';
  const fecha = new Date(Number(partes[1]), Number(partes[2]) - 1, Number(partes[3]));
  return new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }).format(fecha);
};

export const textoDeBaja = (usuario) => {
  const fecha = fechaDeBaja(usuario?.baja_fecha);
  const quien = String(usuario?.baja_por_nombre ?? '').trim();
  return ['Dado de baja', fecha && `el ${fecha}`, quien && `por ${quien}`].filter(Boolean).join(' ');
};

export const cuentaDadaDeBaja = (respuesta) =>
  respuesta?.code === CODIGO_CUENTA_DADA_DE_BAJA
  || (respuesta?.status === 'success' && respuesta?.user && !estaActivo(respuesta.user));

export const sesionDadaDeBaja = (respuesta) =>
  respuesta?.status === 'success' && respuesta?.active !== undefined && !estaActivo({ active: Number(respuesta.active) });
