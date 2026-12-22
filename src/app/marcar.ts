import { aIso } from '../datos/fechas.ts';
import { guardarFicha, type Contenido } from '../datos/fusion.ts';
import { nombreEstado } from '../datos/nombres.ts';
import type { Ficha } from '../datos/tipos.ts';
import { useApp } from './contexto.ts';

/** Marks a place, plan, trip or film as done today, with one tap and an undo. */
export function useMarcarHecho() {
  const { hoy, mutar, avisar } = useApp();
  const poner = (id: string, parcial: Partial<Ficha>) => (c: Contenido) => {
    const actual = c.fichas.find((x) => x.id === id);
    return actual ? guardarFicha(c, { ...actual, ...parcial, modificado: new Date().toISOString() }) : c;
  };
  return async (f: Ficha) => {
    if (!(await mutar(poner(f.id, { estado: 'hecho', hechoEl: aIso(hoy), porConfirmar: false })))) return;
    avisar({
      texto: `${nombreEstado(f.tipo, 'hecho')}: ${f.titulo}`,
      accion: { etiqueta: 'Deshacer', hacer: () => void mutar(poner(f.id, { estado: f.estado, porConfirmar: f.porConfirmar })) },
    });
  };
}
