import { cn } from '../clases';
import { aplanar, claseSx, color as colorTema, separarSistema } from './estilo';

const SOLO_DE_DISENO = new Set(['IconComponent', 'MenuProps', 'alignItems', 'allowScrollButtonsMobile', 'color', 'dense', 'disableElevation', 'disableGutters', 'disablePointerEvents', 'disableRipple', 'disableSpacing', 'disableTypography', 'disableUnderline', 'divider', 'edge', 'elevation', 'indicatorColor', 'input', 'inset', 'label', 'margin', 'maxRows', 'native', 'notched', 'orientation', 'overlap', 'padding', 'raised', 'scrollButtons', 'shrink', 'square', 'textAlign', 'textColor', 'timeout', 'useFlexGap', 'variant', 'wrapped']);

const paraElNavegador = (props) => Object.fromEntries(Object.entries(props).filter(([k]) => !SOLO_DE_DISENO.has(k)));

/**
 * La base de todas las piezas: une sus clases con los estilos de sx.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {(string|Function)} [props.como] Etiqueta o componente que se pinta.
 * @param {string} [props.base] Clases propias de la pieza.
 * @param {string} [props.className] Clases adicionales.
 * @param {object} [props.sx] Estilos puntuales.
 * @param {object} [props.sistema] Estilos que la pieza calcula sola; sx les gana.
 * @returns {object} La pieza.
 */
export const Pieza = ({ como = 'div', base, className, sx, sistema, ...props }) => {
  const Como = como;
  const limpias = typeof como === 'string' ? paraElNavegador(props) : props;
  return <Como className={cn(base, className, claseSx(sistema ? [sistema, aplanar(sx)] : sx)) || undefined} {...limpias} />;
};

/**
 * Un contenedor que acepta estilos como propiedades.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.component] Etiqueta HTML o componente que se pinta.
 * @param {object} [props.sx] Estilos puntuales.
 * @param {string} [props.className] Clases adicionales.
 * @returns {object} La pieza.
 */
export const Box = ({ component = 'div', sx, className, ...props }) => {
  const [sistema, resto] = separarSistema(props);
  return <Pieza como={component} base="ImaBox-root" className={className} sx={sx} sistema={sistema} {...resto} />;
};

const separarHijos = (hijos, divisor) => {
  const lista = (Array.isArray(hijos) ? hijos.flat() : [hijos]).filter((h) => h !== null && h !== undefined && h !== false);
  return lista.flatMap((h, i) => (i === 0 ? [h] : [<span key={`divisor-${i}`} className="contents">{divisor}</span>, h]));
};

/**
 * Acomoda sus hijos en fila o columna con separación pareja.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.component] Etiqueta HTML o componente que se pinta.
 * @param {(string|object)} [props.direction] Dirección del acomodo o del orden.
 * @param {(number|object)} [props.spacing] Separación, en pasos de 8 px.
 * @param {(object|boolean)} [props.divider] Línea entre elementos.
 * @param {object} [props.sx] Estilos puntuales.
 * @param {string} [props.className] Clases adicionales.
 * @param {object} props.children Contenido.
 * @returns {object} La pieza.
 */
export const Stack = ({ component = 'div', direction = 'column', spacing, divider, sx, className, children, ...props }) => {
  const [sistema, resto] = separarSistema(props);
  const propio = { flexDirection: direction, ...(spacing !== undefined && { gap: spacing }), ...sistema };
  return (
    <Pieza como={component} base="ImaStack-root" className={className} sx={sx} sistema={propio} {...resto}>
      {divider ? separarHijos(children, divider) : children}
    </Pieza>
  );
};

const PUNTOS = ['xs', 'sm', 'md', 'lg', 'xl'];

const anchoRejilla = (valor) => {
  if (valor === 'grow' || valor === true) return { flexBasis: '0', flexGrow: 1, maxWidth: '100%', width: 'auto' };
  if (valor === 'auto') return { flexBasis: 'auto', flexGrow: 0, width: 'auto', maxWidth: 'none' };
  return { flexBasis: 'auto', flexGrow: 0, maxWidth: 'none', width: `calc(100% * ${valor} / 12 - (12 - ${valor}) * var(--hueco, 0px) / 12)` };
};

const tamanoRejilla = (size) => {
  if (size === undefined || size === null) return {};
  if (typeof size !== 'object') return anchoRejilla(size);
  return Object.fromEntries(PUNTOS.filter((p) => size[p] !== undefined && size[p] !== false).map((p) => [p, anchoRejilla(size[p])]));
};

const aHueco = (v) => (typeof v === 'number' ? `${v * 8}px` : v);

/**
 * Una rejilla de doce columnas.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.component] Etiqueta HTML o componente que se pinta.
 * @param {boolean} [props.container] Si es la rejilla y no una celda.
 * @param {(string|number|object)} [props.size] Tamaño.
 * @param {(number|object)} [props.spacing] Separación, en pasos de 8 px.
 * @param {(number|object)} [props.rowSpacing] Separación vertical.
 * @param {(number|object)} [props.columnSpacing] Separación horizontal.
 * @param {(string|object)} [props.direction] Dirección del acomodo o del orden.
 * @param {object} [props.sx] Estilos puntuales.
 * @param {string} [props.className] Clases adicionales.
 * @returns {object} La pieza.
 */
export const Grid = ({ component = 'div', container = false, size, spacing, rowSpacing, columnSpacing, direction, sx, className, ...props }) => {
  const [sistema, resto] = separarSistema(props);
  const horizontal = columnSpacing ?? spacing ?? 0;
  const hueco = horizontal !== null && typeof horizontal === 'object'
    ? Object.fromEntries(Object.entries(horizontal).map(([k, v]) => [k, aHueco(v)]))
    : aHueco(horizontal);
  const propio = {
    ...tamanoRejilla(size),
    ...(container && {
      display: 'flex', flexWrap: 'wrap', columnGap: horizontal, rowGap: rowSpacing ?? spacing ?? 0,
      ...(direction && { flexDirection: direction }),
      '& > .ImaGrid-root': { '--hueco': typeof hueco === 'object' ? hueco : hueco || '0px' },
    }),
    ...sistema,
  };
  return <Pieza como={component} base="ImaGrid-root" className={className} sx={sx} sistema={propio} {...resto} />;
};

const TOPES = { xs: 444, sm: 600, md: 900, lg: 1200, xl: 1536 };

/**
 * Centra el contenido y limita su ancho.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.component] Etiqueta HTML o componente que se pinta.
 * @param {(string|boolean)} [props.maxWidth] Ancho máximo.
 * @param {boolean} [props.disableGutters] Quita el margen lateral.
 * @param {object} [props.sx] Estilos puntuales.
 * @returns {object} La pieza.
 */
export const Container = ({ component = 'div', maxWidth = 'lg', disableGutters = false, sx, ...props }) => (
  <Pieza como={component} base={cn('ImaContainer-root', !disableGutters && 'con-margen')} sx={sx} sistema={maxWidth ? { maxWidth: TOPES[maxWidth] ?? maxWidth } : {}} {...props} />
);

const ETIQUETAS = { h1: 'h1', h2: 'h2', h3: 'h3', h4: 'h4', h5: 'h5', h6: 'h6', subtitle1: 'h6', subtitle2: 'h6', body1: 'p', body2: 'p', caption: 'span', overline: 'span', button: 'span' };

/**
 * Texto con las medidas del sistema.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.variant] Variante visual.
 * @param {string} [props.component] Etiqueta HTML o componente que se pinta.
 * @param {boolean} [props.gutterBottom] Deja aire debajo.
 * @param {boolean} [props.noWrap] Corta el texto en una línea.
 * @param {string} [props.align] Alineación.
 * @param {boolean} [props.paragraph] Si se separa como párrafo.
 * @param {object} [props.sx] Estilos puntuales.
 * @param {string} [props.className] Clases adicionales.
 * @returns {object} La pieza.
 */
export const Typography = ({ variant = 'body1', component, gutterBottom = false, noWrap = false, align, paragraph = false, sx, className, ...props }) => {
  const [sistema, resto] = separarSistema(props);
  return (
    <Pieza
      como={component || ETIQUETAS[variant] || 'span'}
      base={cn('ImaTypography-root', `ImaTypography-${variant}`, gutterBottom && 'con-aire', noWrap && 'en-una-linea')}
      className={className}
      sx={sx}
      sistema={{ ...(align && { textAlign: align }), ...(paragraph && { mb: 2 }), ...sistema }}
      {...resto}
    />
  );
};

/**
 * Una superficie sobre el fondo de la pantalla.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.component] Etiqueta HTML o componente que se pinta.
 * @param {number} [props.elevation] Altura de la sombra.
 * @param {string} [props.variant] Variante visual.
 * @param {object} [props.sx] Estilos puntuales.
 * @returns {object} La pieza.
 */
export const Paper = ({ component = 'div', elevation = 0, variant, sx, ...props }) => (
  <Pieza como={component} base={cn('ImaPaper-root', (variant === 'outlined' || elevation > 0) && 'con-borde', elevation > 0 && 'elevada')} sx={sx} {...props} />
);

/**
 * Una tarjeta con borde.
 *
 * @param {object} props Propiedades de la pieza.
 * @returns {object} La pieza.
 */
export const Card = ({ ...props }) => <Paper variant="outlined" {...props} className={cn('ImaCard-root', props.className)} />;
/**
 * El contenido de una tarjeta.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.component] Etiqueta HTML o componente que se pinta.
 * @returns {object} La pieza.
 */
export const CardContent = ({ component, ...props }) => <Pieza como={component} base="ImaCardContent-root" {...props} />;
/**
 * La zona de una tarjeta que se puede pulsar.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.href] Dirección, si navega.
 * @param {string} [props.component] Etiqueta HTML o componente que se pinta.
 * @returns {object} La pieza.
 */
export const CardActionArea = ({ href, component, ...props }) => (
  <Pieza como={component || (href ? 'a' : 'button')} href={href} data-slot="tarjeta" base="ImaCardActionArea-root" {...props} />
);
/**
 * La imagen de una tarjeta.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.component] Etiqueta HTML o componente que se pinta.
 * @param {string} [props.image] Dirección de la imagen.
 * @param {number} [props.height] Alto en píxeles.
 * @param {object} [props.sx] Estilos puntuales.
 * @returns {object} La pieza.
 */
export const CardMedia = ({ component = 'img', image, height, sx, ...props }) => (
  <Pieza como={component} src={image} base="ImaCardMedia-root" sx={{ ...(height && { height: Number(height) }), ...aplanar(sx) }} {...props} />
);

/**
 * Una línea que separa.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.orientation] Horizontal o vertical.
 * @param {boolean} [props.flexItem] Si se estira con su fila.
 * @param {object} props.children Contenido.
 * @returns {object} La pieza.
 */
export const Divider = ({ orientation = 'horizontal', flexItem = false, children, ...props }) => {
  if (children) return <Pieza role="separator" base="ImaDivider-root con-texto" {...props}><span>{children}</span></Pieza>;
  return <Pieza como="hr" base={cn('ImaDivider-root', orientation === 'vertical' && 'vertical', flexItem && 'elastica')} {...props} />;
};

/**
 * La foto o las iniciales de una persona.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.src] Dirección de la imagen.
 * @param {string} [props.alt] Descripción de la imagen.
 * @param {object} props.children Contenido.
 * @param {string} [props.variant] Variante visual.
 * @returns {object} La pieza.
 */
export const Avatar = ({ src, alt, children, variant, ...props }) => (
  <Pieza base={cn('ImaAvatar-root', variant === 'square' && 'cuadrado')} {...props}>
    {src ? <img src={src} alt={alt || ''} /> : children}
  </Pieza>
);

/**
 * Varios avatares encimados.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {number} [props.max] Tope.
 * @param {object} props.children Contenido.
 * @returns {object} La pieza.
 */
export const AvatarGroup = ({ max = 5, children, ...props }) => {
  const lista = (Array.isArray(children) ? children.flat() : [children]).filter(Boolean);
  const visibles = lista.length > max ? lista.slice(0, max - 1) : lista;
  return (
    <Pieza base="ImaAvatarGroup-root" {...props}>
      {visibles}
      {lista.length > max && <Avatar>+{lista.length - max + 1}</Avatar>}
    </Pieza>
  );
};

/**
 * El indicador redondo de espera.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {(string|number|object)} [props.size] Tamaño.
 * @param {number} [props.thickness] Grosor del trazo.
 * @param {string} [props.color] Tono, por su nombre en la paleta.
 * @param {object} [props.sx] Estilos puntuales.
 * @returns {object} La pieza.
 */
export const CircularProgress = ({ size = 32, thickness = 3.6, color = 'primary', sx, ...props }) => (
  <Pieza como="span" role="progressbar" aria-label="Cargando" base="ImaCircularProgress-root" sx={sx} sistema={{ width: Number(size) || size, height: Number(size) || size, color: colorTema(color) }} {...props}>
    <svg viewBox="22 22 44 44"><circle cx="44" cy="44" r="20" fill="none" strokeWidth={thickness} /></svg>
  </Pieza>
);

/**
 * La barra de avance.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.variant] Variante visual.
 * @param {*} [props.value] Valor actual.
 * @returns {object} La pieza.
 */
export const LinearProgress = ({ variant = 'indeterminate', value = 0, ...props }) => (
  <Pieza role="progressbar" aria-valuenow={variant === 'determinate' ? Math.round(value) : undefined} base={cn('ImaLinearProgress-root', variant !== 'determinate' && 'sin-fin')} {...props}>
    <span className="ImaLinearProgress-bar" style={variant === 'determinate' ? { width: `${Math.min(100, Math.max(0, value))}%` } : undefined} />
  </Pieza>
);

/**
 * Un globo con un número sobre otro elemento.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {object} [props.badgeContent] Número o texto del globo.
 * @param {string} [props.color] Tono, por su nombre en la paleta.
 * @param {string} [props.variant] Variante visual.
 * @param {boolean} [props.invisible] Si se oculta el globo.
 * @param {number} [props.max] Tope.
 * @param {object} props.children Contenido.
 * @returns {object} La pieza.
 */
export const Badge = ({ badgeContent, color = 'error', variant, invisible, max = 99, children, ...props }) => {
  const oculto = invisible ?? (variant !== 'dot' && (badgeContent === 0 || badgeContent === null || badgeContent === undefined));
  return (
    <Pieza como="span" base="ImaBadge-root" {...props}>
      {children}
      {!oculto && (
        <span key={badgeContent} className={cn('ImaBadge-badge brota', `tono-${color}`, variant === 'dot' && 'punto')}>
          {variant === 'dot' ? null : badgeContent > max ? `${max}+` : badgeContent}
        </span>
      )}
    </Pieza>
  );
};

/**
 * El hueco gris que ocupa el lugar de un dato mientras llega.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.variant] Variante visual.
 * @param {(number|string)} [props.width] Ancho.
 * @param {number} [props.height] Alto en píxeles.
 * @param {object} [props.sx] Estilos puntuales.
 * @returns {object} La pieza.
 */
export const Skeleton = ({ variant = 'text', width, height, sx, ...props }) => (
  <Pieza como="span" aria-hidden="true" base={cn('ImaSkeleton-root', `ImaSkeleton-${variant}`)} sx={sx} sistema={{ ...(width !== undefined && { width }), ...(height !== undefined && { height }) }} {...props} />
);
