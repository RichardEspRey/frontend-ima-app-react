import { Tooltip as Radix } from 'radix-ui';

/**
 * Coordina los tiempos de todas las ayudas; va una vez en la raíz.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {object} props.children Contenido.
 * @returns {object} La pieza.
 */
export const ProveedorTooltip = ({ children }) => (
  <Radix.Provider delayDuration={250} skipDelayDuration={150}>{children}</Radix.Provider>
);

/**
 * La ayuda que aparece al pasar el ratón o llegar con el teclado.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {object} [props.texto] Texto.
 * @param {string} [props.lado] Lado en el que aparece.
 * @param {boolean} [props.apagado] No la enseña, sin volver a montar el contenido.
 * @param {object} props.children Contenido.
 * @returns {object} La pieza.
 */
export const Tooltip = ({ texto, lado = 'top', apagado = false, children }) => {
  if (!texto) return children;
  return (
    <Radix.Root>
      <Radix.Trigger asChild>{children}</Radix.Trigger>
      {!apagado && <Radix.Portal>
        <Radix.Content
          side={lado}
          sideOffset={6}
          collisionPadding={8}
          className="z-[1500] max-w-80 animate-[aparecer-panel_.14s_var(--ease-salida)] rounded-md bg-[#1d2940] px-2.5 py-1.5 text-xs font-medium text-[#f4f6fa] shadow-2"
        >
          {texto}
        </Radix.Content>
      </Radix.Portal>}
    </Radix.Root>
  );
};
