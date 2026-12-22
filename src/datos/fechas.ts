import type { Ficha } from './tipos.ts';

/** A calendar day without time zone; month is 1-12. */
export type Dia = { a: number; m: number; d: number };

export const diaLocal = (f = new Date()): Dia => ({ a: f.getFullYear(), m: f.getMonth() + 1, d: f.getDate() });

export const aUtc = ({ a, m, d }: Dia) => Date.UTC(a, m - 1, d);

export const aIso = ({ a, m, d }: Dia) => `${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

const diasDelMes = (a: number, m: number) => new Date(Date.UTC(a, m, 0)).getUTCDate();

export type Ocurrencia = { dia: Dia; dias: number; anual: boolean; anios?: number };

/** Next occurrence of a date. 29 February falls on the 28th in common years. */
export function ocurrencia(fecha: string, recurrente: Ficha['recurrente'], hoy: Dia = diaLocal()): Ocurrencia {
  const partes = fecha.split('-').map(Number);
  const [origen, m, d] = (partes.length === 3 ? partes : [undefined, ...partes]) as [number | undefined, number, number];
  const anual = recurrente === 'anual' || origen === undefined;
  let dia: Dia;
  if (anual) {
    const enAnio = (a: number): Dia => ({ a, m, d: Math.min(d, diasDelMes(a, m)) });
    dia = enAnio(Math.max(hoy.a, origen ?? 0));
    if (aUtc(dia) < aUtc(hoy)) dia = enAnio(dia.a + 1);
  } else {
    dia = { a: origen!, m, d };
  }
  const r: Ocurrencia = { dia, anual, dias: Math.round((aUtc(dia) - aUtc(hoy)) / 86_400_000) };
  if (anual && origen !== undefined && dia.a > origen) r.anios = dia.a - origen;
  return r;
}

export function formatearDia(dia: Dia, opciones: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat('es-ES', { ...opciones, timeZone: 'UTC' }).format(aUtc(dia));
}

/** Formats a stored ISO date or timestamp; returns the text unchanged if it is not a date. */
export function formatearFecha(texto: string): string {
  const soloDia = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto);
  const f = soloDia ? new Date(Number(soloDia[1]), Number(soloDia[2]) - 1, Number(soloDia[3])) : new Date(texto);
  if (Number.isNaN(f.getTime())) return texto;
  return new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }).format(f);
}

export function cuentaAtras(dias: number): string {
  if (dias === 0) return 'Hoy';
  if (dias === 1) return 'Mañana';
  if (dias === -1) return 'Ayer';
  return dias > 0 ? `En ${dias} días` : `Hace ${-dias} días`;
}

export type FechaProxima = { ficha: Ficha; o: Ocurrencia };

/** Upcoming dates first (soonest on top), then past one-off dates (most recent on top). */
export function ordenarFechas(fichas: Ficha[], hoy: Dia = diaLocal()): { proximas: FechaProxima[]; pasadas: FechaProxima[] } {
  const todas = fichas.flatMap((ficha) => (ficha.tipo === 'fecha' && ficha.fecha ? [{ ficha, o: ocurrencia(ficha.fecha, ficha.recurrente, hoy) }] : []));
  return {
    proximas: todas.filter((x) => x.o.dias >= 0).sort((a, b) => a.o.dias - b.o.dias),
    pasadas: todas.filter((x) => x.o.dias < 0).sort((a, b) => b.o.dias - a.o.dias),
  };
}
