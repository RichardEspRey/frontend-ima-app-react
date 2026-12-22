import { useColorScheme } from '@mui/material/styles';
import { DesktopIcon } from '@phosphor-icons/react/dist/csr/Desktop';
import { MoonIcon } from '@phosphor-icons/react/dist/csr/Moon';
import { SunIcon } from '@phosphor-icons/react/dist/csr/Sun';
import { Button } from './ui/button';
import { Menu, MenuContenido, MenuDisparador, MenuGrupo, MenuOpcionMarcable } from './ui/menu';

const OPCIONES = [
  { valor: 'light', nombre: 'Claro', icono: SunIcon },
  { valor: 'dark', nombre: 'Oscuro', icono: MoonIcon },
  { valor: 'system', nombre: 'Igual que la computadora', icono: DesktopIcon },
];

const SelectorTema = () => {
  const { mode, setMode, colorScheme } = useColorScheme();
  const Icono = colorScheme === 'dark' ? MoonIcon : SunIcon;

  return (
    <Menu>
      <MenuDisparador>
        <Button variant="discreto" size="icono" aria-label="Cambiar entre modo claro y oscuro"><Icono /></Button>
      </MenuDisparador>
      <MenuContenido>
        <MenuGrupo value={mode} onValueChange={setMode}>
          {OPCIONES.map((o) => (
            <MenuOpcionMarcable key={o.valor} value={o.valor} icono={o.icono}>{o.nombre}</MenuOpcionMarcable>
          ))}
        </MenuGrupo>
      </MenuContenido>
    </Menu>
  );
};

export default SelectorTema;
