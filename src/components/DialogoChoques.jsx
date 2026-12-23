import { useState } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Dialog, DialogTitle, DialogContent, DialogActions } from '@/components/ui/piezas';
import { DIALOG_PAPER_SX, DIALOG_TITLE_SX, DIALOG_CONTENT_SX, DIALOG_ACTIONS_SX } from '../styles/estilosTabla';
import { MIO, SUYO } from '../utils/choquesViaje';

const Opcion = ({ nombre, valor, titulo, texto, elegida, onElegir }) => (
  <label
    className={cn(
      'flex min-w-0 cursor-pointer items-start gap-2.5 rounded-md border p-3 transition-colors duration-150 focus-within:ring-[3px] focus-within:ring-anillo',
      elegida ? 'border-accion bg-accion-suave' : 'border-line-strong bg-surface hover:bg-surface-3'
    )}
  >
    <input type="radio" name={nombre} value={valor} checked={elegida} onChange={() => onElegir(valor)} className="mt-0.5 accent-(--accion)" />
    <span className="min-w-0">
      <span className="block text-xs text-fg-muted">{titulo}</span>
      <span className="block text-sm font-semibold break-words text-fg">{texto}</span>
    </span>
  </label>
);

const Contenido = ({ choques, onGuardar, onCancelar }) => {
  const [elecciones, setElecciones] = useState({});
  const faltan = choques.filter(({ id }) => !elecciones[id]).length;
  const elegir = (id, valor) => setElecciones((previas) => ({ ...previas, [id]: valor }));

  return (
    <>
      <DialogTitle sx={DIALOG_TITLE_SX}>
        Alguien más cambió este viaje
        <p className="m-0 mt-1 text-sm text-fg-muted">
          Otra persona guardó cambios en lo mismo que tú mientras lo editabas. Elige qué se queda; lo demás se conserva de los dos.
        </p>
      </DialogTitle>
      <DialogContent sx={DIALOG_CONTENT_SX}>
        <div className="flex flex-col gap-5">
          {choques.map(({ id, donde, etiqueta, mio, suyo }) => (
            <fieldset key={id} className="m-0 min-w-0 border-0 p-0">
              <legend className="mb-2 p-0 text-sm font-semibold text-fg">{donde} · {etiqueta}</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                <Opcion nombre={id} valor={MIO} titulo="Tu cambio" texto={mio} elegida={elecciones[id] === MIO} onElegir={(v) => elegir(id, v)} />
                <Opcion nombre={id} valor={SUYO} titulo="Lo que ya está guardado" texto={suyo} elegida={elecciones[id] === SUYO} onElegir={(v) => elegir(id, v)} />
              </div>
            </fieldset>
          ))}
        </div>
      </DialogContent>
      <DialogActions sx={DIALOG_ACTIONS_SX}>
        {faltan > 0 && <span className="mr-auto text-sm text-fg-muted">{faltan === 1 ? 'Falta 1 por elegir' : `Faltan ${faltan} por elegir`}</span>}
        <Button variant="contorno" onClick={onCancelar}>Seguir editando</Button>
        <Button onClick={() => onGuardar(elecciones)} disabled={faltan > 0}>Guardar</Button>
      </DialogActions>
    </>
  );
};

export const DialogoChoques = ({ choques, onGuardar, onCancelar }) => (
  <Dialog open={Boolean(choques)} onClose={onCancelar} maxWidth="sm" fullWidth PaperProps={{ sx: DIALOG_PAPER_SX }}>
    {choques && <Contenido key={choques.map(({ id }) => id).join()} choques={choques} onGuardar={onGuardar} onCancelar={onCancelar} />}
  </Dialog>
);
