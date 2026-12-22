import { aIso } from '../datos/fechas.ts';
import { guardarFicha, type Contenido } from '../datos/fusion.ts';
import { estadoDe, nombreEstado } from '../datos/nombres.ts';
import type { Ficha } from '../datos/tipos.ts';
import { useApp } from './contexto.ts';

/** Ticks a place, plan, trip or film as done today, or unticks it. Always with an undo. */
export function useAlternarHecho() {
  const { hoy, mutar, avisar } = useApp();
  const poner = (id: string, parcial: Partial<Ficha>) => (c: Contenido) => {
    const actual = c.fichas.find((x) => x.id === id);
    return actual ? guardarFicha(c, { ...actual, ...parcial, modificado: new Date().toISOString() }) : c;
  };
  return async (f: Ficha) => {
    const hecho = estadoDe(f) === 'hecho';
    const cambio: Partial<Ficha> = hecho ? { estado: 'pendiente' } : { estado: 'hecho', hechoEl: aIso(hoy), porConfirmar: false };
    if (!(await mutar(poner(f.id, cambio)))) return;
    const { estado, hechoEl, valoracion, porConfirmar } = f;
    avisar({
      texto: `${hecho ? 'Pendiente otra vez' : nombreEstado(f.tipo, 'hecho')}: ${f.titulo}`,
      accion: { etiqueta: 'Deshacer', hacer: () => void mutar(poner(f.id, { estado, hechoEl, valoracion, porConfirmar })) },
    });
  };
}
