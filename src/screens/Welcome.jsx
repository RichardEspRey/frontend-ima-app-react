import { useCallback, useEffect, useMemo, useState } from 'react';
import { Collapse, Dialog } from '@/components/ui/piezas';
import { ArrowLeftIcon } from '@phosphor-icons/react/dist/csr/ArrowLeft';
import { ArrowRightIcon } from '@phosphor-icons/react/dist/csr/ArrowRight';
import { BellIcon } from '@phosphor-icons/react/dist/csr/Bell';
import { BookOpenTextIcon } from '@phosphor-icons/react/dist/csr/BookOpenText';
import { CaretDownIcon } from '@phosphor-icons/react/dist/csr/CaretDown';
import { ChecksIcon } from '@phosphor-icons/react/dist/csr/Checks';
import { ChartLineUpIcon } from '@phosphor-icons/react/dist/csr/ChartLineUp';
import { XIcon } from '@phosphor-icons/react/dist/csr/X';
import { useAvisosStore } from '../store/useAvisosStore';
import { TEXTOS } from './welcomeTextos';
import { agruparAvisosPorFamilia } from '../utils/avisosHome';
import { obtenerMisKpis } from '../services/kpis';
import TarjetaKpi from '../components/Kpis/TarjetaKpi';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Pestanas } from '../components/ui/pestanas';
import { MESES_EN_INICIO } from '../utils/kpis';
import { cn } from '@/lib/utils';
import { mensajeDeError } from '../utils/errores';
import { Cifra } from '@/components/ui/palomita';
import { Suelto } from '@/components/ui/estado';

const AVISOS_POR_TARJETA = 4;
const FOCO = 'focus-visible:ring-[3px] focus-visible:ring-anillo';
const IDIOMAS = [{ id: 'es', label: 'ES' }, { id: 'en', label: 'EN' }];
const POLITICAS = ['general', 'calidad', 'seguridad'];

const IDIOMA_KEY = 'ima-home-idioma';
const leerIdioma = () => {
  try {
    return localStorage.getItem(IDIOMA_KEY) === 'en' ? 'en' : 'es';
  } catch {
    return 'es';
  }
};

const haceCuanto = (createdAt) => {
  const fecha = new Date(String(createdAt).replace(' ', 'T'));
  const min = Math.round((Date.now() - fecha.getTime()) / 60000);
  if (Number.isNaN(min)) return '';
  if (min < 1) return 'Justo ahora';
  if (min < 60) return `Hace ${min} min`;
  const hrs = Math.round(min / 60);
  if (hrs < 24) return `Hace ${hrs} h`;
  return fecha.toLocaleDateString('es-MX', { day: '2-digit', month: 'short' });
};

const TituloSeccion = ({ children, nota }) => (
  <div className="mb-3 flex items-baseline justify-between gap-4">
    <h2 className="text-lg font-semibold text-fg">{children}</h2>
    {nota && <p className="text-xs text-fg-subtle">{nota}</p>}
  </div>
);

const Vacio = ({ icono, titulo, texto, children }) => (
  <div className="flex flex-col items-center rounded-lg border border-line bg-surface px-6 py-12 text-center">
    <span className="mb-3 text-fg-subtle [&_svg]:size-7">{icono}</span>
    <p className="text-base font-semibold text-fg">{titulo}</p>
    <p className="mt-1 max-w-[46ch] text-sm text-fg-muted">{texto}</p>
    {children && <div className="mt-4">{children}</div>}
  </div>
);

const ListaAvisos = ({ avisos, abrir }) => (
  <div className="pb-2 pl-10">
    <ul className="list-none">
      {avisos.slice(0, AVISOS_POR_TARJETA).map((a) => (
        <li key={a.id}>
          <button
            type="button"
            data-slot="aviso"
            onClick={() => abrir?.(a)}
            className={cn('flex w-full items-start gap-3 rounded-md px-2.5 py-2 text-left transition-colors duration-150 hover:bg-surface-3', FOCO)}
          >
            <span className="min-w-0 flex-1">
              <span className={cn('block truncate text-sm', a.leida ? 'font-medium text-fg-muted' : 'font-semibold text-fg')}>{a.titulo}</span>
              {a.subtitulo && <span className="block truncate text-xs text-fg-subtle">{a.subtitulo}</span>}
            </span>
            <span className="flex shrink-0 items-center gap-2 pt-0.5 text-xs text-fg-subtle">
              {haceCuanto(a.created_at)}
              <span className={cn('size-2 rounded-full', a.leida ? 'bg-transparent' : 'bg-accion')} />
            </span>
          </button>
        </li>
      ))}
    </ul>
    {avisos.length > AVISOS_POR_TARJETA && (
      <p className="px-2.5 pt-1 text-xs text-fg-subtle">
        y {avisos.length - AVISOS_POR_TARJETA} más en la campana de notificaciones
      </p>
    )}
  </div>
);

const SeccionAvisos = ({ grupo, abierta, onAlternar, abrir }) => {
  const { aspecto } = grupo.avisos[0];
  const Icono = aspecto.icono;
  const total = grupo.avisos.length;
  const sinLeer = grupo.avisos.filter((a) => !a.leida).length;

  return (
    <li className="border-t border-line px-2 py-1">
      <button
        type="button"
        data-slot="aviso"
        onClick={onAlternar}
        aria-expanded={abierta}
        className={cn('flex h-11 w-full items-center gap-3 rounded-md px-2.5 text-left transition-colors duration-150 hover:bg-surface-3', FOCO)}
      >
        <Icono sx={{ fontSize: 20, color: aspecto.color }} />
        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-fg-2">{grupo.titulo}</span>
        <span className="text-xs text-fg-subtle"><Cifra>{total}</Cifra> {total === 1 ? 'aviso' : 'avisos'}</span>
        <span className="flex w-14 justify-end">
          {sinLeer > 0 ? (
            <span key={sinLeer} title={`${sinLeer} sin leer`} className="brota flex h-5 min-w-5 items-center justify-center rounded-[5px] bg-accion px-1.5 text-xs font-semibold text-white">{sinLeer}</span>
          ) : (
            <span className="text-xs text-fg-subtle">Al día</span>
          )}
        </span>
        <CaretDownIcon className={cn('size-3.5 shrink-0 text-fg-subtle transition-transform duration-200 ease-salida', abierta && 'rotate-180')} />
      </button>
      <Collapse in={abierta} unmountOnExit><ListaAvisos avisos={grupo.avisos} abrir={abrir} /></Collapse>
    </li>
  );
};

const FamiliaAvisos = ({ familia, abrir }) => {
  const [abierta, setAbierta] = useState(null);

  return (
    <section className="rounded-lg border border-line bg-surface">
      <header className="flex h-12 items-center justify-between gap-3 px-4">
        <h3 className="truncate text-base font-semibold text-fg">{familia.nombre}</h3>
        {familia.sinLeer > 0 ? <Badge tono="marca">{familia.sinLeer} sin leer</Badge> : <Suelto tenue className="text-sm">Todo leído</Suelto>}
      </header>
      <ul className="list-none">
        {familia.grupos.map((g) => (
          <SeccionAvisos
            key={g.tipo}
            grupo={g}
            abierta={abierta === g.tipo}
            onAlternar={() => setAbierta((actual) => (actual === g.tipo ? null : g.tipo))}
            abrir={abrir}
          />
        ))}
      </ul>
    </section>
  );
};

const ResumenAvisos = () => {
  const avisos = useAvisosStore((e) => e.avisos);
  const abrir = useAvisosStore((e) => e.abrir);
  const marcarTodas = useAvisosStore((e) => e.marcarTodas);

  const familias = useMemo(() => agruparAvisosPorFamilia(avisos), [avisos]);
  const sinLeer = familias.reduce((suma, f) => suma + f.sinLeer, 0);

  return (
    <div className="min-w-0">
      <div className="mb-3 flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 className="text-lg font-semibold text-fg">Notificaciones</h2>
        {familias.length > 0 && (
          <div className="flex items-center gap-3">
            {sinLeer > 0 && <p className="text-xs text-fg-subtle">{sinLeer} sin leer en total</p>}
            <Button size="sm" variant="contorno" disabled={sinLeer === 0} onClick={() => marcarTodas?.()}>
              <ChecksIcon />Marcar todo como leído
            </Button>
          </div>
        )}
      </div>
      {familias.length === 0 ? (
        <Vacio
          icono={<BellIcon />}
          titulo="No tienes notificaciones"
          texto="Los avisos que recibas se mostrarán aquí."
        />
      ) : (
        <div className="flex flex-col gap-4">
          {familias.map((familia) => <FamiliaAvisos key={familia.id} familia={familia} abrir={abrir} />)}
        </div>
      )}
    </div>
  );
};

const CargandoKpi = () => (
  <div aria-hidden="true" className="latido rounded-lg border border-line bg-surface p-5">
    <div className="h-4 w-40 rounded bg-surface-4" />
    <div className="mt-5 h-8 w-24 rounded bg-surface-4" />
    <div className="mt-5 h-24 rounded bg-surface-3" />
  </div>
);

const PanelIndicadores = () => {
  const [kpis, setKpis] = useState(null);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    try {
      setKpis(await obtenerMisKpis());
      setError('');
    } catch (err) {
      setError(mensajeDeError(err, 'No se pudieron cargar los indicadores.'));
      setKpis((previos) => previos ?? []);
    }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  let contenido;
  if (kpis === null) {
    contenido = <><CargandoKpi /><CargandoKpi /></>;
  } else if (error && kpis.length === 0) {
    contenido = (
      <Vacio icono={<ChartLineUpIcon />} titulo="No se pudieron cargar" texto={error}>
        <Button variant="contorno" size="sm" onClick={cargar}>Volver a intentar</Button>
      </Vacio>
    );
  } else if (kpis.length === 0) {
    contenido = (
      <Vacio
        icono={<ChartLineUpIcon />}
        titulo="Sin indicadores asignados"
        texto="Los indicadores se asignan en el Gestor de KPIs."
      />
    );
  } else {
    contenido = kpis.map((kpi) => <TarjetaKpi key={kpi.clave} kpi={kpi} meses={MESES_EN_INICIO} />);
  }

  return (
    <div className="min-w-0">
      <TituloSeccion nota={`Últimos ${MESES_EN_INICIO} meses`}>Indicadores</TituloSeccion>
      <div className="flex flex-col gap-4">{contenido}</div>
    </div>
  );
};

const Empresa = ({ t, onLeer }) => (
  <div className="max-w-[1040px]">
    <TituloSeccion>{t.quienesSomos}</TituloSeccion>
    <dl className="rounded-lg border border-line bg-surface">
      {['mision', 'vision', 'valores'].map((clave) => (
        <div key={clave} className="grid gap-x-10 gap-y-2 border-t border-line px-6 py-5 first:border-t-0 md:grid-cols-[220px_1fr]">
          <dt>
            <p className="text-lg font-semibold text-fg">{t[clave].titulo}</p>
            {t[clave].eyebrow !== t[clave].titulo && <p className="mt-0.5 text-sm text-fg-subtle">{t[clave].eyebrow}</p>}
          </dt>
          <dd>
            {t[clave].lista && (
              <div className="mb-3 flex flex-wrap gap-1.5">{t[clave].lista.map((valor) => <Badge key={valor}>{valor}</Badge>)}</div>
            )}
            <p className="max-w-[70ch] text-base leading-relaxed text-fg-2">{t[clave].texto}</p>
          </dd>
        </div>
      ))}
    </dl>

    <ul className="mt-6 list-none rounded-lg border border-line bg-surface">
      {POLITICAS.map((clave) => (
        <li key={clave} className="border-t border-line first:border-t-0">
          <button
            type="button"
            data-slot="politica"
            onClick={() => onLeer(clave)}
            className={cn('group grid w-full items-center gap-x-10 gap-y-2 px-6 py-5 text-left transition-colors duration-150 hover:bg-surface-2 active:bg-surface-3 md:grid-cols-[220px_1fr_auto]', FOCO)}
          >
            <span>
              <span className="block text-base font-semibold text-fg">{t[clave].titulo}</span>
              <span className="mt-0.5 block text-sm text-fg-subtle">{t.politica}</span>
            </span>
            <span className="max-w-[60ch] text-sm leading-relaxed text-fg-muted">{t[clave].resumen}</span>
            <span className="flex items-center gap-1.5 text-sm font-semibold text-marca-texto">
              {t.leerCompleta}
              <ArrowRightIcon className="size-4 transition-transform duration-200 ease-salida group-hover:translate-x-0.5" />
            </span>
          </button>
        </li>
      ))}
    </ul>
  </div>
);

const DialogoPolitica = ({ abierto, texto, t, onCerrar }) => (
  <Dialog open={abierto && Boolean(texto)} onClose={onCerrar} maxWidth="md" fullWidth scroll="paper" aria-labelledby="titulo-politica">
    {texto && (
      <>
        <header className="flex items-center justify-between gap-4 border-b border-line px-7 py-4">
          <div>
            <h2 id="titulo-politica" className="text-xl font-semibold text-fg">{texto.titulo}</h2>
            <p className="text-sm text-fg-subtle">IMA EXPRESS LLC</p>
          </div>
          <Button variant="discreto" size="icono" aria-label={t.cerrar} onClick={onCerrar}><XIcon /></Button>
        </header>
        <div className="overflow-y-auto px-7 py-6">
          <div className="flex max-w-[72ch] flex-col gap-4 text-base leading-relaxed text-fg-2">
            {texto.parrafos.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
          </div>
          {texto.anexo && (
            <section className="mt-8 border-t border-line pt-6">
              <h3 className="text-lg font-semibold text-fg">{texto.anexo.titulo}</h3>
              <p className="text-sm text-fg-subtle">{texto.anexo.eyebrow}</p>
              <div className="mt-4 flex max-w-[72ch] flex-col gap-4 text-base leading-relaxed text-fg-2">
                {texto.anexo.parrafos.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
              </div>
            </section>
          )}
        </div>
        <footer className="flex justify-end border-t border-line px-7 py-4">
          <Button onClick={onCerrar}>{t.cerrar}</Button>
        </footer>
      </>
    )}
  </Dialog>
);

export const Welcome = () => {
  const [verPoliticas, setVerPoliticas] = useState(false);
  const [idioma, setIdioma] = useState(leerIdioma);
  const [politica, setPolitica] = useState(null);
  const [dialogoAbierto, setDialogoAbierto] = useState(false);
  const t = TEXTOS[idioma];

  const cambiarIdioma = (nuevo) => {
    setIdioma(nuevo);
    try {
      localStorage.setItem(IDIOMA_KEY, nuevo);
    } catch {
      return;
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
        <div className="min-w-0 flex-1 basis-[420px]">
          <h1 className="text-2xl font-semibold tracking-[-0.015em] text-fg">{t.bienvenida}</h1>
          <p className="mt-1 max-w-[72ch] text-sm text-fg-muted">{verPoliticas ? t.introPoliticas : t.introAvisos}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Pestanas compacta etiqueta="Idioma" valor={idioma} onCambio={cambiarIdioma} opciones={IDIOMAS} />
          <Button variant="contorno" onClick={() => setVerPoliticas((v) => !v)}>
            {verPoliticas ? <ArrowLeftIcon /> : <BookOpenTextIcon />}
            {verPoliticas ? t.volver : t.verPoliticas}
          </Button>
        </div>
      </div>

      {verPoliticas ? (
        <Empresa t={t} onLeer={(clave) => { setPolitica(clave); setDialogoAbierto(true); }} />
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <ResumenAvisos />
          <PanelIndicadores />
        </div>
      )}

      <DialogoPolitica abierto={dialogoAbierto} texto={politica && t[politica]} t={t} onCerrar={() => setDialogoAbierto(false)} />
    </div>
  );
};
