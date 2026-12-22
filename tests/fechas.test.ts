import { describe, expect, it } from 'vitest';
import { cuentaAtras, ocurrencia, ordenarFechas } from '../src/datos/fechas.ts';
import { TITULO_DISCRETO, crearIcs } from '../src/datos/ics.ts';
import { ficha } from './ejemplos.ts';

const dia = (a: number, m: number, d: number) => ({ a, m, d });

describe('cuentas atrás', () => {
  it('cruza el cambio de año', () => {
    expect(ocurrencia('01-02', 'anual', dia(2026, 12, 30))).toMatchObject({ dia: dia(2027, 1, 2), dias: 3 });
  });

  it('el mismo día es hoy y el día siguiente salta un año', () => {
    expect(ocurrencia('12-22', 'anual', dia(2026, 12, 22)).dias).toBe(0);
    expect(ocurrencia('12-21', 'anual', dia(2026, 12, 22))).toMatchObject({ dia: dia(2027, 12, 21), dias: 364 });
  });

  it('el 29 de febrero cae el 28 en años comunes y el 29 en bisiestos', () => {
    expect(ocurrencia('02-29', 'anual', dia(2027, 1, 1)).dia).toEqual(dia(2027, 2, 28));
    expect(ocurrencia('02-29', 'anual', dia(2027, 3, 1)).dia).toEqual(dia(2028, 2, 29));
    expect(ocurrencia('2000-02-29', 'anual', dia(2028, 2, 29))).toMatchObject({ dias: 0, anios: 28 });
  });

  it('cuenta los años desde la fecha original', () => {
    expect(ocurrencia('1998-05-04', 'anual', dia(2026, 12, 22))).toMatchObject({ dia: dia(2027, 5, 4), anios: 29 });
  });

  it('una fecha única pasada da días negativos y no se mueve', () => {
    expect(ocurrencia('2026-12-20', undefined, dia(2026, 12, 22))).toMatchObject({ dia: dia(2026, 12, 20), dias: -2, anual: false });
  });

  it('una fecha anual que empieza en el futuro no se adelanta', () => {
    expect(ocurrencia('2028-03-03', 'anual', dia(2026, 12, 22)).dia).toEqual(dia(2028, 3, 3));
  });

  it('no se descuadra con el cambio de hora', () => {
    expect(ocurrencia('03-30', 'anual', dia(2027, 3, 27)).dias).toBe(3);
  });

  it('lo dice en castellano', () => {
    expect([0, 1, 5, -1, -3].map(cuentaAtras)).toEqual(['Hoy', 'Mañana', 'En 5 días', 'Ayer', 'Hace 3 días']);
  });

  it('ordena las próximas primero y aparta las pasadas', () => {
    const f = (id: string, fecha: string) => ficha(id, { tipo: 'fecha', fecha });
    const r = ordenarFechas([f('lejos', '11-01'), f('pasada', '2026-01-01'), f('cerca', '12-25'), ficha('otra')], dia(2026, 12, 22));
    expect(r.proximas.map((x) => x.ficha.id)).toEqual(['cerca', 'lejos']);
    expect(r.pasadas.map((x) => x.ficha.id)).toEqual(['pasada']);
  });
});

describe('archivo de calendario', () => {
  const ahora = new Date(2026, 11, 22, 10, 0);
  const lineas = (ics: string) => ics.replace(/\r\n /g, '').split('\r\n');
  const fecha = ficha('cumple-de-cleo', { tipo: 'fecha', titulo: 'Cumpleaños de Cleo', detalle: 'Pedir tarta', fecha: '12-31', recurrente: 'anual' });

  it('crea un evento anual de todo el día con tres avisos', () => {
    const l = lineas(crearIcs(fecha, TITULO_DISCRETO, ahora));
    expect(l).toContain('DTSTART;VALUE=DATE:20261231');
    expect(l).toContain('DTEND;VALUE=DATE:20270101');
    expect(l).toContain('RRULE:FREQ=YEARLY');
    expect(l).toContain('SUMMARY:Recordatorio C');
    expect(l.filter((x) => x.startsWith('TRIGGER:'))).toEqual(['TRIGGER:-P29DT15H', 'TRIGGER:-P6DT15H', 'TRIGGER:-PT15H']);
    expect(l.at(-2)).toBe('END:VCALENDAR');
  });

  it('no filtra el título, el detalle ni el identificador de la ficha', () => {
    const ics = crearIcs(fecha, TITULO_DISCRETO, ahora);
    expect(ics).not.toMatch(/Cleo|cleo|tarta/);
  });

  it('el 29 de febrero se repite el último día de febrero', () => {
    const l = lineas(crearIcs({ ...fecha, fecha: '2000-02-29' }, 'x', ahora));
    expect(l).toContain('DTSTART;VALUE=DATE:20270228');
    expect(l).toContain('RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1');
  });

  it('una fecha única no se repite', () => {
    const ics = crearIcs({ ...fecha, fecha: '2027-03-05', recurrente: undefined }, 'x', ahora);
    expect(ics).not.toContain('RRULE');
  });

  it('escapa el texto y pliega las líneas a 75 octetos', () => {
    const titulo = 'Cena; vino, pan\\queso\n' + 'ñ'.repeat(80);
    const ics = crearIcs(fecha, titulo, ahora);
    for (const linea of ics.split('\r\n')) expect(new TextEncoder().encode(linea).length).toBeLessThanOrEqual(75);
    expect(lineas(ics)).toContain(`SUMMARY:Cena\\; vino\\, pan\\\\queso\\n${'ñ'.repeat(80)}`);
  });
});
