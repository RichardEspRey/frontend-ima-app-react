import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MagnifyingGlassIcon } from '@phosphor-icons/react/dist/csr/MagnifyingGlass';
import { Dialog } from '../../shared/ui/piezas';
import { cn } from '../../shared/ui/clases';
import { useAuthStore } from '../../entities/session';
import { useSesion } from '../../shared/auth';
import { buscarPantallas, pantallasPara } from './menuPermitido';

const ES_MAC = /mac/i.test(navigator.platform ?? '');
const ATAJO = ES_MAC ? '⌘ K' : 'Ctrl K';

/**
 * El campo y las pantallas que coinciden, manejables con flechas y Enter.
 *
 * @param {object} props Propiedades del componente.
 * @param {Function} props.onCerrar Cierra el buscador.
 * @returns {object} La lista.
 */
const Lista = ({ onCerrar }) => {
  const navigate = useNavigate();
  const { userPermissions } = useAuthStore();
  const { esTotal: esAdmin } = useSesion();
  const [texto, setTexto] = useState('');
  const [marcada, setMarcada] = useState(0);
  const campo = useRef(null);
  const lista = useRef(null);
  const id = useId();

  const pantallas = useMemo(() => pantallasPara({ esAdmin, permisos: userPermissions }), [esAdmin, userPermissions]);
  const resultados = useMemo(() => buscarPantallas(pantallas, texto), [pantallas, texto]);

  useEffect(() => { campo.current?.focus(); }, []);

  useEffect(() => {
    lista.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [marcada, resultados]);

  const abrir = (pantalla) => {
    if (!pantalla) return;
    onCerrar();
    navigate(pantalla.ruta);
  };

  const alTeclear = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      abrir(resultados[marcada]);
      return;
    }
    const paso = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!paso || resultados.length === 0) return;
    e.preventDefault();
    setMarcada((i) => (i + paso + resultados.length) % resultados.length);
  };

  return (
    <div className="flex max-h-[min(460px,70vh)] flex-col">
      <div className="flex h-12 shrink-0 items-center gap-2.5 border-b border-line px-4">
        <MagnifyingGlassIcon className="size-[18px] shrink-0 text-fg-subtle" />
        <input
          ref={campo}
          data-slot="input"
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-controls={`${id}-lista`}
          aria-activedescendant={resultados[marcada] ? `${id}-${marcada}` : undefined}
          aria-label="Buscar pantalla"
          autoComplete="off"
          spellCheck={false}
          placeholder="Buscar pantalla"
          value={texto}
          onChange={(e) => { setTexto(e.target.value); setMarcada(0); }}
          onKeyDown={alTeclear}
          className="h-full min-w-0 flex-1 text-base text-fg placeholder:text-fg-subtle"
        />
      </div>
      <ul ref={lista} id={`${id}-lista`} role="listbox" aria-label="Pantallas" className="m-0 min-h-0 flex-1 list-none overflow-y-auto p-1.5">
        {resultados.map((pantalla, i) => (
          <li
            key={pantalla.ruta}
            id={`${id}-${i}`}
            role="option"
            aria-selected={i === marcada}
            onMouseMove={() => setMarcada(i)}
            onClick={() => abrir(pantalla)}
            className={cn('flex h-9 cursor-pointer items-center justify-between gap-4 rounded-md px-3 text-sm', i === marcada && 'bg-surface-3')}
          >
            <span className="truncate font-medium text-fg">{pantalla.nombre}</span>
            {pantalla.seccion && <span className="shrink-0 text-xs text-fg-subtle">{pantalla.seccion}</span>}
          </li>
        ))}
        {resultados.length === 0 && (
          <li className="px-3 py-8 text-center text-sm text-fg-muted">Ninguna pantalla coincide con «{texto}».</li>
        )}
      </ul>
    </div>
  );
};

/**
 * El buscador de pantallas del encabezado. También se abre con Ctrl K (⌘ K en Mac),
 * salvo que ya haya otra ventana, menú o lista abiertos.
 *
 * @returns {object} El botón y su ventana.
 */
const BuscadorPantallas = () => {
  const [abierto, setAbierto] = useState(false);

  useEffect(() => {
    const alTeclear = (e) => {
      if (e.key.toLowerCase() !== 'k' || !(ES_MAC ? e.metaKey : e.ctrlKey) || e.shiftKey || e.altKey) return;
      const otroDialogo = document.querySelector('.ImaCapa, [role="menu"], [role="listbox"], [role="dialog"]');
      e.preventDefault();
      setAbierto((v) => (v ? false : !otroDialogo));
    };
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, []);

  const cerrar = () => setAbierto(false);

  return (
    <>
      <button
        type="button"
        data-slot="buscador"
        aria-label="Buscar pantalla"
        aria-keyshortcuts={ES_MAC ? 'Meta+K' : 'Control+K'}
        onClick={() => setAbierto(true)}
        className="mr-1 flex h-9 items-center gap-2 rounded-md px-2.5 text-sm text-fg-subtle transition-colors duration-150 hover:bg-surface-3 hover:text-fg focus-visible:ring-[3px] focus-visible:ring-anillo xl:w-56 xl:border xl:border-line-strong xl:bg-surface"
      >
        <MagnifyingGlassIcon className="size-[17px] shrink-0" />
        <span className="hidden xl:inline">Buscar pantalla</span>
        <kbd className="ml-auto hidden rounded border border-line bg-surface-2 px-1.5 font-sans text-2xs font-medium text-fg-subtle xl:inline">{ATAJO}</kbd>
      </button>
      <Dialog open={abierto} onClose={cerrar} maxWidth={520} fullWidth className="al-inicio" aria-label="Buscar pantalla">
        <Lista onCerrar={cerrar} />
      </Dialog>
    </>
  );
};

export default BuscadorPantallas;
