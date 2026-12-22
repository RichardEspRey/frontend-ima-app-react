import { DesktopIcon } from '@phosphor-icons/react/dist/csr/Desktop';
import { MoonIcon } from '@phosphor-icons/react/dist/csr/Moon';
import { SunIcon } from '@phosphor-icons/react/dist/csr/Sun';
import { Button } from './ui/button';
import { useTema } from '../styles/temaActivo';
import { Menu, MenuContenido, MenuDisparador, MenuGrupo, MenuOpcionMarcable } from './ui/menu';

const OPCIONES = [
  { valor: 'light', nombre: 'Claro', icono: SunIcon },
  { valor: 'dark', nombre: 'Oscuro', icono: MoonIcon },
  { valor: 'system', nombre: 'Igual que la computadora', icono: DesktopIcon },
];

const SelectorTema = () => {
  const { modo, esquema, cambiarModo } = useTema();
  const Icono = esquema === 'dark' ? MoonIcon : SunIcon;

  return (
    <Menu>
      <MenuDisparador>
        <Button variant="discreto" size="icono" aria-label="Cambiar entre modo claro y oscuro"><Icono /></Button>
      </MenuDisparador>
      <MenuContenido>
        <MenuGrupo value={modo} onValueChange={cambiarModo}>
          {OPCIONES.map((o) => (
            <MenuOpcionMarcable key={o.valor} value={o.valor} icono={o.icono}>{o.nombre}</MenuOpcionMarcable>
          ))}
        </MenuGrupo>
      </MenuContenido>
    </Menu>
  );
};

export default SelectorTema;
